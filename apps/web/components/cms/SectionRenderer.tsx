import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { loadFaqItems, loadHelpCategoryItems } from "@/lib/cms/load";
import { SAMPLE_NGN, SAMPLE_PX } from "@/lib/cms/samples";
import type { CmsSection } from "@/lib/cms/types";
import { PhoneMockup, VirtualCardsVisual } from "./PhoneMockup";
import { RateCalculator } from "./RateCalculator";

function bandStyle(bg?: string): CSSProperties | undefined {
  if (bg === "surface") return { background: "var(--surface)" };
  if (bg === "brand") return { background: "var(--brand)", color: "#fff" };
  if (bg === "lime") return { background: "var(--lime)", color: "#0b0d17" };
  if (bg === "ink") return { background: "#0b0d17", color: "#fff" };
  return undefined;
}

function featureStyle(style: string): CSSProperties {
  if (style === "brand") return { background: "var(--brand)", color: "#fff" };
  if (style === "lime") return { background: "var(--lime)", color: "#0b0d17" };
  if (style === "ink") return { background: "#0b0d17", color: "#fff" };
  return {};
}

function fmtNgn(n: number) {
  return `₦${n.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
}

function coinClass(symbol: string) {
  return `coin sm c-${symbol.toLowerCase()}`;
}

function coinGlyph(symbol: string) {
  const map: Record<string, string> = {
    BTC: "₿",
    ETH: "Ξ",
    USDT: "T",
    USDC: "$",
    SOL: "S",
    BNB: "B",
    TRX: "T",
    USD: "$",
  };
  return map[symbol] ?? symbol[0];
}

export function SectionRenderer({ section }: { section: CmsSection }) {
  const d = section.data;
  const bg = d.background as string | undefined;

  switch (section.type) {
    case "hero":
      return (
        <div className={bg === "brand" || bg === "ink" ? "hero band" : "band"} style={bandStyle(bg)}>
          <div className="wrap in" style={d.media ? undefined : { gridTemplateColumns: "1fr" }}>
            <div>
              {d.badge ? <span className="pill lime">{String(d.badge)}</span> : null}
              <h1 style={{ marginTop: d.badge ? 20 : 0, color: bg === "brand" || bg === "ink" ? "#fff" : undefined }}>
                {String(d.headline)}
              </h1>
              <p className="lead" style={bg === "ink" ? { color: "#b9bfd3" } : undefined}>
                {String(d.lead)}
              </p>
              <div className="row ctas">
                {d.primaryCta ? (
                  <Link
                    className="btn btn-lime"
                    href={(d.primaryCta as { href: string }).href}
                    style={{ minHeight: 54, paddingInline: 28, fontSize: 16 }}
                  >
                    {(d.primaryCta as { label: string }).label}
                  </Link>
                ) : null}
                {d.secondaryCta ? (
                  <Link
                    className="btn"
                    href={(d.secondaryCta as { href: string }).href}
                    style={{
                      color: "#fff",
                      borderColor: "rgb(255 255 255 / .35)",
                      minHeight: 54,
                    }}
                  >
                    {(d.secondaryCta as { label: string }).label}
                  </Link>
                ) : null}
              </div>
              {Array.isArray(d.trustPoints) && d.trustPoints.length > 0 ? (
                <div className="row badges">
                  {(d.trustPoints as Array<{ iconKey: string; text: string }>).map((t) => (
                    <span key={t.text} className="row" style={{ gap: 8 }}>
                      <Icon name={t.iconKey} />
                      {t.text}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
            {d.media === "phoneMockup" ? (
              <div className="stage">
                <PhoneMockup />
                {Array.isArray(d.floatingCards) ? (
                  <>
                    <div className="floatcard" style={{ left: 0, top: "8%" }}>
                      <span className="stamp" style={{ width: 36, height: 36 }}>
                        <Icon name="check" />
                      </span>
                      <div>
                        <b>{(d.floatingCards as Array<{ title: string }>)[0]?.title}</b>
                        <div className="muted small">
                          {(d.floatingCards as Array<{ subtitle: string }>)[0]?.subtitle}
                        </div>
                      </div>
                    </div>
                    <div className="floatcard" style={{ right: 0, bottom: "16%" }}>
                      <span className="coin sm c-usdt">T</span>
                      <div>
                        <b className="num">{(d.floatingCards as Array<{ title: string }>)[1]?.title}</b>
                        <div className="up small">
                          {(d.floatingCards as Array<{ subtitle: string }>)[1]?.subtitle}
                        </div>
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      );

    case "rateTicker": {
      const assets = (d.assets as string[]) ?? [];
      const items = assets
        .map((c) => {
          const px = SAMPLE_PX[c] ?? 1;
          return `<span><span class="coin sm c-${c.toLowerCase()}">${coinGlyph(c)}</span><b>${c}/NGN</b><span class="num">${fmtNgn(px * SAMPLE_NGN)}</span></span>`;
        })
        .join("");
      return (
        <div className="ticker" aria-label="Sample rates">
          <div className="track" dangerouslySetInnerHTML={{ __html: items + items }} />
        </div>
      );
    }

    case "rateCalculator":
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap grid2" style={{ alignItems: "center", gap: 48 }}>
            <div>
              <h2>{String(d.heading)}</h2>
              <p className="muted" style={{ marginTop: 14, fontSize: 18 }}>
                {String(d.body)}
              </p>
              {Array.isArray(d.highlightRows) ? (
                <div className="list" style={{ marginTop: 24 }}>
                  {(
                    d.highlightRows as Array<{
                      symbol: string;
                      label: string;
                      sublabel: string;
                    }>
                  ).map((row) => (
                    <div className="li" key={row.symbol}>
                      <span className={coinClass(row.symbol)}>{coinGlyph(row.symbol)}</span>
                      <div className="grow">
                        <div className="t">{row.label}</div>
                        <div className="s">{row.sublabel}</div>
                      </div>
                      <b className="num">
                        {fmtNgn((SAMPLE_PX[row.symbol] ?? 1) * SAMPLE_NGN)}
                      </b>
                    </div>
                  ))}
                </div>
              ) : null}
              {d.note ? (
                <p className="note" style={{ marginTop: 10 }}>
                  {String(d.note)}
                </p>
              ) : null}
            </div>
            <RateCalculator
              fromAssets={(d.fromAssets as string[]) ?? ["USDT"]}
              toCurrencies={(d.toCurrencies as string[]) ?? ["NGN"]}
              defaultAmount={String(d.defaultAmount ?? "500")}
              ctaLabel={String(d.ctaLabel)}
              ctaHref={String(d.ctaHref)}
            />
          </div>
        </div>
      );

    case "featureGrid":
      return (
        <div className="band" style={bandStyle(bg)} id="products">
          <div className="wrap">
            <div className="row between" style={{ alignItems: "flex-end" }}>
              {d.heading ? <h2 style={{ maxWidth: "16ch" }}>{String(d.heading)}</h2> : <span />}
              {d.linkLabel && d.linkHref ? (
                <Link className="btn btn-ghost" href={String(d.linkHref)}>
                  {String(d.linkLabel)}
                </Link>
              ) : null}
            </div>
            <div className="grid4" style={{ marginTop: 32 }}>
              {(
                d.items as Array<{
                  iconKey: string;
                  title: string;
                  body: string;
                  style: string;
                }>
              ).map((item) => (
                <div
                  key={item.title}
                  className={item.style === "plain" ? "feature card" : "feature"}
                  style={featureStyle(item.style)}
                >
                  <div
                    className="ico"
                    style={
                      item.style === "plain"
                        ? { background: "var(--brand-soft)", color: "var(--brand)" }
                        : item.style === "lime"
                          ? { background: "rgb(0 0 0 / .08)" }
                          : undefined
                    }
                  >
                    <Icon name={item.iconKey} />
                  </div>
                  <h3>{item.title}</h3>
                  <p
                    className={item.style === "plain" ? "muted" : undefined}
                    style={item.style !== "plain" && item.style !== "lime" ? { opacity: 0.85 } : undefined}
                  >
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case "steps":
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap">
            <h2>{String(d.heading)}</h2>
            <ol className="steps" style={{ padding: 0, margin: "36px 0 0" }}>
              {(d.items as Array<{ title: string; body: string }>).map((s) => (
                <li key={s.title}>
                  <h3>{s.title}</h3>
                  <p className="muted" style={{ marginTop: 6 }}>
                    {s.body}
                  </p>
                </li>
              ))}
            </ol>
            {d.ctaLabel && d.ctaHref ? (
              <Link className="btn btn-primary" href={String(d.ctaHref)} style={{ marginTop: 32 }}>
                {String(d.ctaLabel)}
              </Link>
            ) : null}
          </div>
        </div>
      );

    case "spotlight": {
      const reverse = Boolean(d.reverse);
      const visual =
        d.visual === "virtualCards" ? (
          <VirtualCardsVisual />
        ) : d.visual === "usdAccountCard" ? (
          <div className="card brand" style={{ padding: 28 }}>
            <div className="small" style={{ opacity: 0.8 }}>
              Your USD account
            </div>
            <div className="kv" style={{ marginTop: 14 }}>
              <div>
                <span style={{ color: "#c9cdff" }}>Account name</span>
                <b>Ada Okafor</b>
              </div>
              <div>
                <span style={{ color: "#c9cdff" }}>Account number</span>
                <b className="num">8301 2297 4410</b>
              </div>
              <div>
                <span style={{ color: "#c9cdff" }}>Routing (ACH)</span>
                <b className="num">026 073 150</b>
              </div>
              <div>
                <span style={{ color: "#c9cdff" }}>Bank</span>
                <b>Partner Bank, NY</b>
              </div>
            </div>
          </div>
        ) : d.visual === "assetList" ? (
          <div className="card soft" style={{ padding: 28 }}>
            <div className="list">
              {[
                ["BTC", "Bitcoin", "$96,420.00", "+2.4%", "up"],
                ["ETH", "Ethereum", "$3,418.00", "−0.8%", "down"],
                ["USDT", "Tether", "$1.00", "0.0%", "muted"],
                ["SOL", "Solana", "$212.40", "+5.1%", "up"],
              ].map(([sym, name, price, ch, cls]) => (
                <div className="li" key={sym}>
                  <span className={coinClass(sym)}>{coinGlyph(sym)}</span>
                  <div className="grow">
                    <div className="t">{name}</div>
                    <div className="s">{sym}</div>
                  </div>
                  <div className="r">
                    <b className="num">{price}</b>
                    <div className={`${cls} small`}>{ch}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null;

      const copy = (
        <div>
          {d.eyebrowPill ? <span className="pill brand">{String(d.eyebrowPill)}</span> : null}
          <h2 style={{ marginTop: d.eyebrowPill ? 12 : 0 }}>{String(d.heading)}</h2>
          <p className={bg === "lime" ? undefined : "muted"} style={{ marginTop: 12, fontSize: 18 }}>
            {String(d.body)}
          </p>
          {Array.isArray(d.bullets) ? (
            <ul className="muted" style={{ marginTop: 14, lineHeight: 2 }}>
              {(d.bullets as string[]).map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          ) : null}
          {Array.isArray(d.ctas) && d.ctas.length > 0 ? (
            <div className="row" style={{ marginTop: 24 }}>
              {(d.ctas as Array<{ label: string; href: string }>).map((c, i) => (
                <Link
                  key={c.href + c.label}
                  className={i === 0 ? "btn btn-primary" : "btn"}
                  href={c.href}
                  style={
                    i > 0 && bg === "lime"
                      ? { borderColor: "rgb(0 0 0 / .2)" }
                      : undefined
                  }
                >
                  {c.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      );

      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap grid2" style={{ alignItems: "center", gap: 48 }}>
            {reverse ? (
              <>
                {visual}
                {copy}
              </>
            ) : (
              <>
                {copy}
                {visual}
              </>
            )}
          </div>
        </div>
      );
    }

    case "iconCards":
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap">
            {Boolean(d.heading || d.body) ? (
              <div className="grid2" style={{ gap: 48, alignItems: "center", marginBottom: 28 }}>
                <div>
                  {d.heading ? <h2>{String(d.heading)}</h2> : null}
                  {d.body ? (
                    <p className="muted" style={{ marginTop: 14, fontSize: 18 }}>
                      {String(d.body)}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
            <div className="grid2">
              {(d.items as Array<{ iconKey: string; title: string; body: string }>).map((item) => (
                <div className="card soft" key={item.title}>
                  <span style={{ color: "var(--brand)" }}>
                    <Icon name={item.iconKey} />
                  </span>
                  <h4 style={{ marginTop: 10 }}>{item.title}</h4>
                  <p className="muted small">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case "codeSample":
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap grid2" style={{ gap: 48, alignItems: "center" }}>
            <div>
              {d.pill ? <span className="pill lime">{String(d.pill)}</span> : null}
              <h2
                style={{
                  marginTop: d.pill ? 16 : 0,
                  color: bg === "ink" ? "#fff" : undefined,
                }}
              >
                {String(d.heading)}
              </h2>
              <p
                style={{
                  marginTop: 14,
                  fontSize: 18,
                  color: bg === "ink" ? "#b9bfd3" : undefined,
                }}
                className={bg === "ink" ? undefined : "muted"}
              >
                {String(d.body)}
              </p>
              {Array.isArray(d.ctas) ? (
                <div className="row" style={{ marginTop: 24 }}>
                  {(d.ctas as Array<{ label: string; href: string }>).map((c, i) => (
                    <Link
                      key={c.href + c.label}
                      className={i === 0 ? (bg === "ink" ? "btn btn-lime" : "btn btn-primary") : "btn"}
                      href={c.href}
                      style={
                        i > 0 && bg === "ink"
                          ? { color: "#fff", borderColor: "#2a2f45" }
                          : undefined
                      }
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
            <pre
              style={{
                background: bg === "surface" ? "#0b0d17" : "#121522",
                border: "1px solid #252a3c",
                borderRadius: 20,
                padding: 22,
                fontSize: 14,
                lineHeight: 1.7,
                color: "#cfd3e2",
                margin: 0,
                overflowX: "auto",
              }}
            >
              <code>{String(d.code)}</code>
            </pre>
          </div>
        </div>
      );

    case "faqList": {
      const inline = (d.items as Array<{ question: string; answer: string }> | undefined) ?? [];
      const fromCollection = d.fromCollection;
      const collectionItems =
        fromCollection === "home"
          ? loadFaqItems({ homeOnly: true })
          : fromCollection
            ? loadFaqItems()
            : [];
      const faqItems = collectionItems.length > 0 ? collectionItems : inline;
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap grid2" style={{ gap: 48 }}>
            <div>
              {d.heading ? <h2>{String(d.heading)}</h2> : null}
              {d.body ? (
                <p className="muted" style={{ marginTop: 12 }}>
                  {String(d.body)}{" "}
                  {d.helpHref ? <Link href={String(d.helpHref)}>help centre</Link> : null}
                </p>
              ) : null}
              <p className="small muted" style={{ marginTop: 16 }}>
                FAQ copy is a placeholder until counsel / support ops replace it.
              </p>
            </div>
            <div className="faq">
              {faqItems.map((item, i) => (
                <details key={item.question} open={i === 0}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case "pageHeader":
      return (
        <div className="pagehead band" style={bandStyle(bg)}>
          <div className="wrap">
            <h1>{String(d.heading)}</h1>
            {d.body ? <p>{String(d.body)}</p> : null}
            {d.showSearch ? (
              <div className="inputgrp" style={{ maxWidth: 560, marginTop: 20 }}>
                <span className="addon" style={{ background: "var(--bg)" }}>
                  <Icon name="search" />
                </span>
                <input placeholder="Search articles…" aria-label="Search help" />
              </div>
            ) : null}
            {d.ctaLabel && d.ctaHref ? (
              <Link className="btn btn-primary" href={String(d.ctaHref)} style={{ marginTop: 24 }}>
                {String(d.ctaLabel)}
              </Link>
            ) : null}
          </div>
        </div>
      );

    case "priceTable":
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap">
            {Boolean(d.heading || d.body) ? (
              <div className="grid2" style={{ gap: 48, marginBottom: 24 }}>
                <div>
                  {d.heading ? <h2>{String(d.heading)}</h2> : null}
                  {d.body ? (
                    <p className="muted" style={{ marginTop: 10 }}>
                      {String(d.body)}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
            <div className="tablewrap">
              <table className="stack">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Fee</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {(d.rows as Array<{ service: string; fee: string; notes: string }>).map((r) => (
                    <tr key={r.service}>
                      <td data-l="Service">{r.service}</td>
                      <td data-l="Fee">{r.fee}</td>
                      <td data-l="Notes">{r.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {d.note ? (
              <p className="note" style={{ marginTop: 12 }}>
                {String(d.note)}
              </p>
            ) : null}
          </div>
        </div>
      );

    case "tierCards":
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap">
            <div className="grid3">
              {(
                d.items as Array<{
                  title: string;
                  subtitle: string;
                  limit: string;
                  limitLabel: string;
                  style: string;
                }>
              ).map((t) => (
                <div key={t.title} className={t.style === "brand" ? "card brand" : "card"}>
                  <h3>{t.title}</h3>
                  <p className={t.style === "brand" ? undefined : "muted"} style={t.style === "brand" ? { opacity: 0.85 } : undefined}>
                    {t.subtitle}
                  </p>
                  <div className="kpi" style={{ marginTop: 14 }}>
                    <span className="v">{t.limit}</span>
                    <span className="l" style={t.style === "brand" ? { color: "#c9cdff" } : undefined}>
                      {t.limitLabel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case "ratesTable": {
      const assets = (d.assets as string[]) ?? [];
      const calc = d.calculator as {
        defaultAmount: string;
        fromAssets: string[];
        toCurrencies: string[];
        ctaLabel: string;
        ctaHref: string;
        note?: string;
      };
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap panel2">
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th className="n">We buy at</th>
                    <th className="n">We sell at</th>
                    <th className="n">24h</th>
                    <th className="n">Trade</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((c) => {
                    const px = SAMPLE_PX[c] ?? 1;
                    return (
                      <tr key={c}>
                        <td data-l="Asset">
                          <div className="cellu">
                            <span className={coinClass(c)}>{coinGlyph(c)}</span>
                            <div>
                              <b>{c}</b>
                              <span>{c}</span>
                            </div>
                          </div>
                        </td>
                        <td className="n" data-l="We buy at">
                          {fmtNgn(px * SAMPLE_NGN * 0.992)}
                        </td>
                        <td className="n" data-l="We sell at">
                          {fmtNgn(px * SAMPLE_NGN * 1.008)}
                        </td>
                        <td className="n muted" data-l="24h">
                          0.0%
                        </td>
                        <td className="n">
                          <Link className="btn btn-sm btn-ghost" href={String(d.ctaHref ?? "/signup")}>
                            {String(d.ctaLabel ?? "Trade")}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <RateCalculator
              compact
              fromAssets={calc.fromAssets}
              toCurrencies={calc.toCurrencies}
              defaultAmount={calc.defaultAmount}
              ctaLabel={calc.ctaLabel}
              ctaHref={calc.ctaHref}
              note={calc.note}
            />
          </div>
        </div>
      );
    }

    case "helpCategories": {
      const inline =
        (d.items as Array<{ iconKey: string; title: string; subtitle: string }> | undefined) ??
        [];
      const helpItems =
        d.fromCollection || inline.length === 0 ? loadHelpCategoryItems() : inline;
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap">
            <div className="grid3">
              {helpItems.map((item) => (
                <Link className="hublink" href="/help" key={item.title}>
                  <Icon name={item.iconKey} />
                  <span>
                    <b>{item.title}</b>
                    <small>{item.subtitle}</small>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case "contactForm":
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap grid2" style={{ gap: 48 }}>
            <form className="stackv" action="/contact" method="get">
              <div className="grid2" style={{ gap: 12 }}>
                <label className="f">
                  Full name
                  <input name="name" required />
                </label>
                <label className="f">
                  Email
                  <input name="email" type="email" required />
                </label>
              </div>
              <label className="f">
                Topic
                <select name="topic">
                  {(d.topics as string[]).map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="f">
                Message
                <textarea name="message" required />
              </label>
              <button className="btn btn-primary" type="submit">
                Send message
              </button>
              <p className="note">{String(d.successMessage)}</p>
            </form>
            <div className="stackv">
              {(d.channels as Array<{ iconKey: string; title: string; body: string }>).map(
                (ch) => (
                  <div className="card soft" key={ch.title}>
                    <span style={{ color: "var(--brand)" }}>
                      <Icon name={ch.iconKey} />
                    </span>
                    <h4 style={{ marginTop: 8 }}>{ch.title}</h4>
                    <p className="muted small">{ch.body}</p>
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      );

    default:
      if (process.env.NODE_ENV !== "production") {
        console.warn(`Unknown CMS section type: ${section.type}`);
      }
      return null;
  }
}
