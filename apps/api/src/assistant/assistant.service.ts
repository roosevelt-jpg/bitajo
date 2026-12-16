import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { WalletsService } from "../wallets/wallets.service";
import { PaymentsService } from "../payments/payments.service";
import { SupportService } from "../support/support.service";
import { matchFaqs, SAWA_FAQS } from "./faq";

type Action = { label: string; href: string };

@Injectable()
export class AssistantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallets: WalletsService,
    private readonly payments: PaymentsService,
    private readonly support: SupportService,
  ) {}

  async ask(userId: string, question: string) {
    const text = question.trim();
    if (text.length < 2) throw new BadRequestException("Ask a question");
    if (text.length > 2000) throw new BadRequestException("Question is too long");
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw new NotFoundException("Account not found");

    const lower = text.toLowerCase();
    const citations: string[] = [];
    const actions: Action[] = [];
    const parts: string[] = [];

    if (/(balance|wallet|how much|do i have)/i.test(lower)) {
      const balances = await this.wallets.listBalances(userId);
      const lines = balances.balances.map(
        (row) => `${row.assetCode}: ${row.available.toLocaleString(undefined, { maximumFractionDigits: 8 })}`,
      );
      parts.push(lines.length ? `Your wallet balances:\n${lines.join("\n")}` : "You have no wallet balances yet.");
      citations.push("Your wallets");
      actions.push({ label: "Open wallets", href: "/deposit" });
    }

    if (/(transaction|history|statement|receipt|recent)/i.test(lower)) {
      const history = await this.payments.listHistory(userId);
      const recent = history.items.slice(0, 5);
      parts.push(
        recent.length
          ? `Recent activity:\n${recent
              .map((item) => `${item.type} ${item.status} · ${item.assetCode}`)
              .join("\n")}`
          : "There is no account activity yet.",
      );
      citations.push("Your transactions");
      actions.push({ label: "Open transactions", href: "/history" });
    }

    const ranked = matchFaqs(text);
    const best = ranked[0]?.score ?? 0;
    const faqs = ranked.filter((faq) => faq.score >= 2 && faq.score >= best - 1).slice(0, 2);
    for (const faq of faqs) {
      if (faq.score < 2) continue;
      parts.push(faq.answer);
      citations.push(`FAQ: ${faq.question}`);
      if (faq.href) actions.push({ label: faq.question, href: faq.href });
    }

    const intents: Array<{ test: RegExp; label: string; href: string; hint: string }> = [
      { test: /(send|transfer)/i, label: "Send money", href: "/send", hint: "I can open Send so you can confirm the recipient and amount." },
      { test: /(buy|sell|swap|convert|rate)/i, label: "Buy, sell and swap", href: "/convert", hint: "I can open Buy, sell and swap so you can review the rate before you confirm." },
      { test: /(deposit|add money|receive|fund)/i, label: "Add money", href: "/deposit", hint: "I can open Add money for your receive details." },
      { test: /(withdraw|cash out|payout)/i, label: "Cash out", href: "/withdraw", hint: "I can open Cash out so you can review the payout before you confirm." },
      { test: /(card)/i, label: "Cards", href: "/cards", hint: "I can open Cards for your virtual card." },
      { test: /(gift)/i, label: "Gift cards", href: "/gift-cards", hint: "I can open Gift cards." },
      { test: /(bill|airtime)/i, label: "Bills and airtime", href: "/bills", hint: "I can open Bills and airtime." },
      { test: /(saving)/i, label: "Savings", href: "/savings", hint: "I can open Savings." },
      { test: /(kyc|verify|limit)/i, label: "Verification", href: "/kyc", hint: "I can open Verification." },
    ];
    for (const intent of intents) {
      if (!intent.test.test(lower)) continue;
      parts.push(intent.hint);
      actions.push({ label: intent.label, href: intent.href });
    }

    const wantsPerson = /(human|person|agent|representative|talk to someone|speak to)/i.test(lower);
    if (!parts.length) {
      parts.push(
        "I can answer from the Sawa FAQ, read your balances and recent transactions, and open the right screen for a send, trade, deposit, card, bill, or savings step. Ask about one of those, or ask to talk to a person.",
      );
      actions.push({ label: "Talk to a person", href: "/support" });
    }

    const answer = await this.maybeLive(text, parts.join("\n\n"));
    return {
      answer,
      citations: [...new Set(citations)],
      actions: uniqueActions(actions).slice(0, 4),
      escalateSuggested: wantsPerson || faqs.length === 0,
      faqCount: SAWA_FAQS.length,
    };
  }

  async escalate(userId: string, question: string, transcript: string) {
    const body = `${question.trim()}\n\n${transcript.trim()}`.trim();
    if (body.length < 10) throw new BadRequestException("Add a little more detail before sending this to a person");
    return this.support.create({
      userId,
      subject: "Assistant asked for a person",
      body: body.slice(0, 4000),
    });
  }

  private async maybeLive(question: string, fallback: string): Promise<string> {
    const key = process.env.OPENAI_API_KEY?.trim();
    if (!key) return fallback;
    try {
      const catalog = SAWA_FAQS.map((faq) => `Q: ${faq.question}\nA: ${faq.answer}`).join("\n\n");
      const res = (await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content:
                "You are Sawa support. Answer only from the FAQ and the account facts provided. Never invent a balance, fee, or card number. If the FAQ does not cover the question, say a person can take it.",
            },
            {
              role: "user",
              content: `FAQ:\n${catalog}\n\nAccount facts:\n${fallback}\n\nQuestion: ${question}`,
            },
          ],
        }),
      })) as { ok: boolean; json: () => Promise<unknown> };
      if (!res.ok) return fallback;
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      return data.choices?.[0]?.message?.content?.trim() || fallback;
    } catch {
      return fallback;
    }
  }
}

function uniqueActions(actions: Action[]): Action[] {
  const seen = new Set<string>();
  return actions.filter((action) => {
    if (seen.has(action.href)) return false;
    seen.add(action.href);
    return true;
  });
}
