import { readAiConfig } from "@/lib/cms/ai-store";
import { readCollections } from "@/lib/cms/collections-store";
import { readPricingConfig } from "@/lib/cms/pricing-store";
import { applyBuySpread, applySellSpread } from "@/lib/cms/pricing-types";
import { PRODUCT_FAQS } from "@/lib/ai/catalog";

export type FraudSignal = {
  kind: "velocity" | "device" | "geo" | "amount" | string;
  value?: number;
};

export type AiAskResult = {
  mode: "mock" | "live" | "off";
  answer: string;
  citations: string[];
  suggestions: string[];
};

function tokenize(q: string) {
  return q
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function faqAnswer(question: string): { answer: string; citations: string[] } | null {
  const collections = readCollections();
  const faqs = [
    ...(collections.faqs ?? []),
    ...PRODUCT_FAQS.map(([questionText, answer], index) => ({
      question: questionText,
      answer,
      visible: true,
      id: `product-${index}`,
    })),
  ];
  const tokens = tokenize(question);
  if (!tokens.length || !faqs.length) return null;

  let best: { score: number; q: string; a: string } | null = null;
  for (const f of faqs) {
    if (f.visible === false) continue;
    const hay = `${f.question} ${f.answer}`.toLowerCase();
    const score = tokens.reduce((n, t) => n + (hay.includes(t) ? 1 : 0), 0);
    if (!best || score > best.score) best = { score, q: f.question, a: f.answer };
  }
  if (!best || best.score === 0) return null;
  return {
    answer: best.a,
    citations: [`FAQ: ${best.q}`],
  };
}

function ratesAdvice(): { answer: string; suggestions: string[] } {
  const pricing = readPricingConfig();
  const enabled = (pricing.corridors ?? []).filter((c) => c.enabled);
  const lines = enabled.map((c) => {
    const buy = applyBuySpread(c.usdMid, c.buyMarkupPct);
    const sell = applySellSpread(c.usdMid, c.sellMarkupPct);
    return `${c.country} (${c.code}): mid ${c.usdMid.toFixed(2)} · we buy ${sell.toFixed(2)} · we sell ${buy.toFixed(2)} per USD`;
  });
  const top = [...enabled].sort((a, b) => a.buyMarkupPct - b.buyMarkupPct)[0];
  const suggestions = enabled.map(
    (c) => `Convert USDT → ${c.code} (${c.country})`,
  );
  return {
    answer:
      (lines.length
        ? `Live corridor snapshot:\n${lines.join("\n")}\n`
        : "No corridors enabled yet. ") +
      (top
        ? `Tightest FX markup right now is ${top.country} (${top.code}) at ${top.buyMarkupPct}% buy / ${top.sellMarkupPct}% sell.`
        : "Ask an admin to enable corridors under Pricing & corridors."),
    suggestions,
  };
}

function giftAdvice(): { answer: string; suggestions: string[] } {
  const brands = ["Amazon", "Apple", "Google Play", "Steam", "Xbox", "Nike"];
  return {
    answer:
      "Popular gift cards on Sawa right now: Amazon and Apple for everyday spend, Steam/Xbox for gaming, Google Play for app credit. Pick the brand your recipient already uses — fees and FX are shown before you confirm.",
    suggestions: brands.map((b) => `Buy ${b} gift card`),
  };
}

function inquiryAnswer(question: string): AiAskResult {
  const cfg = readAiConfig();
  if (cfg.mode === "off") {
    return {
      mode: "off",
      answer: "Ask AI is turned off in admin settings.",
      citations: [],
      suggestions: [],
    };
  }

  const q = question.toLowerCase();
  const citations: string[] = [];
  const suggestions: string[] = [];
  const parts: string[] = [];

  const faq = faqAnswer(question);
  if (faq) {
    parts.push(faq.answer);
    citations.push(...faq.citations);
  }

  if (cfg.suggestRates && /(rate|fx|corridor|cedi|naira|convert|usdt|best rate)/i.test(q)) {
    const r = ratesAdvice();
    parts.push(r.answer);
    suggestions.push(...r.suggestions);
    citations.push("Pricing corridors");
  }

  if (cfg.suggestGiftCards && /(gift|card brand|amazon|steam|apple)/i.test(q)) {
    const g = giftAdvice();
    parts.push(g.answer);
    suggestions.push(...g.suggestions);
    citations.push("Gift card catalog");
  }

  if (/(statement|history|receipt|pdf|record|transaction list)/i.test(q)) {
    parts.push(
      "You can download an account statement as PDF from Ask AI → Statements, or open History in the app. Statements cover ledger movements for the selected window.",
    );
    suggestions.push("Generate statement PDF");
    citations.push("Ledger history");
  }

  if (/(fraud|suspicious|block|monitor|unusual)/i.test(q)) {
    parts.push(
      "Transaction monitoring scores deposits, payouts, and gift-card buys. High-risk activity can be blocked or sent for manual review when monitoring is enabled.",
    );
    citations.push("Fraud monitor");
  }

  if (!parts.length) {
    parts.push(
      "I can help with Help Center FAQs, live corridor rates, gift-card picks, account statements, and suspicious-activity checks. Try asking about rates, gift cards, or how to download a statement.",
    );
    suggestions.push("What are today's best rates?", "Which gift card should I buy?", "How do I get a statement?");
  }

  return {
    mode: cfg.mode === "live" ? "live" : "mock",
    answer: parts.join("\n\n"),
    citations: [...new Set(citations)],
    suggestions: [...new Set(suggestions)].slice(0, 6),
  };
}

/** Optional live path — only used when mode=live and OPENAI_API_KEY is set. */
async function tryLiveAnswer(question: string, fallback: AiAskResult): Promise<AiAskResult> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return { ...fallback, mode: "mock", answer: `${fallback.answer}\n\n(Live AI key not configured — using mock.)` };

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "You are Sawa support. Be concise. Prefer the provided context. Never invent balances or secrets.",
          },
          {
            role: "user",
            content: `Context:\n${fallback.answer}\n\nQuestion: ${question}`,
          },
        ],
      }),
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) return fallback;
    return {
      mode: "live",
      answer: text,
      citations: fallback.citations,
      suggestions: fallback.suggestions,
    };
  } catch {
    return fallback;
  }
}

export async function askAi(question: string): Promise<AiAskResult> {
  const cfg = readAiConfig();
  const mock = inquiryAnswer(question);
  if (cfg.mode === "live") return tryLiveAnswer(question, mock);
  return mock;
}

export function monitorActivity(signals: FraudSignal[]) {
  const cfg = readAiConfig();
  if (!cfg.monitorEnabled || cfg.mode === "off") {
    return {
      enabled: false,
      decision: {
        score: 0,
        disposition: "allow" as const,
        reason: "AI monitoring disabled",
        signals: [],
      },
    };
  }
  let score = 0;
  const reasons: string[] = [];
  for (const s of signals) {
    if (s.kind === "velocity" && (s.value ?? 0) > 5) {
      score += 40;
      reasons.push("high velocity");
    }
    if (s.kind === "device" && s.value === 1) {
      score += 25;
      reasons.push("new device");
    }
    if (s.kind === "geo" && s.value === 1) {
      score += 20;
      reasons.push("unusual geo");
    }
    if (s.kind === "amount" && (s.value ?? 0) > 1_000_000) {
      score += 30;
      reasons.push("large amount");
    }
  }
  const disposition =
    score >= 70 ? ("block" as const) : score >= 40 ? ("review" as const) : ("allow" as const);
  return {
    enabled: true,
    decision: {
      score,
      disposition,
      reason: reasons.length ? reasons.join(", ") : "clean",
      signals,
    },
  };
}

export type StatementRow = {
  at: string;
  type: string;
  asset: string;
  amount: string;
  memo?: string;
};

export function buildStatementHtml(input: {
  userLabel: string;
  from: string;
  to: string;
  rows: StatementRow[];
}) {
  const body = input.rows
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.at)}</td><td>${escapeHtml(r.type)}</td><td>${escapeHtml(r.asset)}</td><td style="text-align:right">${escapeHtml(r.amount)}</td><td>${escapeHtml(r.memo ?? "")}</td></tr>`,
    )
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"/><title>Sawa statement</title>
  <style>body{font:14px/1.4 system-ui;color:#0b0d17;padding:32px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border-bottom:1px solid #dde1ec;padding:8px;text-align:left}th{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#6b728a}h1{font-size:22px;margin:0}.muted{color:#6b728a}</style></head><body>
  <h1>Sawa account statement</h1>
  <p class="muted">${escapeHtml(input.userLabel)} · ${escapeHtml(input.from)} → ${escapeHtml(input.to)}</p>
  <table><thead><tr><th>When</th><th>Type</th><th>Asset</th><th>Amount</th><th>Memo</th></tr></thead><tbody>${body || `<tr><td colspan="5" class="muted">No movements in this window (sample empty).</td></tr>`}</tbody></table>
  <p class="muted" style="margin-top:24px">Generated by Sawa Ask AI · not a bank statement</p>
  </body></html>`;
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
