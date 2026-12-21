import Link from "next/link";
import type { CSSProperties } from "react";
import { AskAiPanel } from "@/components/ai/AskAiPanel";
import { CoinBadge } from "@/components/ui/CoinBadge";
import { Icon } from "@/components/ui/Icon";
import {
  resolveHeroBackground,
  type HeroTone,
} from "@/lib/cms/hero-backgrounds";
import { safeCmsHref } from "@/lib/cms/safe-href";
import type { CmsSection } from "@/lib/cms/types";
import {
  DEFAULT_RATE_HIGHLIGHT_ROWS,
  LiveRateHighlights,
  type RateHighlightRow,
} from "./LiveRateHighlights";
import { LiveRateTicker } from "./LiveRateTicker";
import { LiveRatesTable } from "./LiveRatesTable";
import { PhoneMockup, VirtualCardsVisual } from "./PhoneMockup";
import { LiveAssetListVisual } from "./LiveAssetListVisual";
import { RateCalculator } from "./RateCalculator";
import { HelpCategoryHub } from "./HelpCategoryHub";
import { AfricaGlobe } from "./AfricaGlobe";
import { AppScreensBand } from "./AppScreensBand";

function bandStyle(bg?: string): CSSProperties | undefined {
  if (bg === "surface") return { background: "var(--surface)" };
  if (bg === "brand") return { background: "var(--brand)", color: "#fff" };
  if (bg === "lime") return { background: "var(--lime)", color: "#0b0d17" };
  if (bg === "ink") return { background: "#0b0d17", color: "#fff" };
  return undefined;
}

function heroPhotoClass(tone: HeroTone): string {
  return `band-hero-photo tone-${tone}`;
}

function heroPhotoStyle(
  src: string,
  tone: HeroTone,
  bg?: string,
  position = "center",
): CSSProperties {
  const base = bandStyle(bg) ?? {};
  const backgroundColor =
    typeof base.background === "string" ? base.background : undefined;
  return {
    backgroundColor,
    backgroundImage: `url(${src})`,
    backgroundSize: "cover",
    backgroundPosition: position,
    backgroundRepeat: "no-repeat",
    color: tone === "dark" ? "#fff" : "#0b0d17",
  };
}

function featureStyle(style: string): CSSProperties {
  if (style === "brand") return { background: "var(--brand)", color: "#fff" };
  if (style === "lime") return { background: "var(--lime)", color: "#0b0d17" };
  if (style === "ink") return { background: "#0b0d17", color: "#fff" };
  return {};
}

export function SectionRenderer({ section }: { section: CmsSection }) {
  const d = section.data;
  const bg = d.background as string | undefined;
  const heroBg = resolveHeroBackground(section.key, d);
  const photoTone = heroBg?.tone;
  const onDarkPhoto = photoTone === "dark" || (!heroBg && (bg === "brand" || bg === "ink"));

  switch (section.type) {
    case "hero":
      return (
        <div
          className={[
            bg === "brand" || bg === "ink" || heroBg ? "hero band" : "band",
            heroBg ? heroPhotoClass(heroBg.tone) : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={
            heroBg
              ? heroPhotoStyle(heroBg.src, heroBg.tone, bg, heroBg.position)
              : bandStyle(bg)
          }
        >
          <div className="wrap in" style={d.media ? undefined : { gridTemplateColumns: "1fr" }}>
            <div className="rise-in">
              {d.badge ? <span className="pill lime">{String(d.badge)}</span> : null}
              <h1
                style={{
                  marginTop: d.badge ? 20 : 0,
                  color: onDarkPhoto ? "#fff" : undefined,
                }}
              >
                {String(d.headline)}
              </h1>
              <p
                className="lead"
                style={
                  onDarkPhoto
                    ? { color: "rgb(255 255 255 / .88)" }
                    : undefined
                }
              >
                {String(d.lead)}
              </p>
              <div className="row ctas">
                {d.primaryCta ? (
                  <Link
                    className="btn btn-lime"
                    href={safeCmsHref((d.primaryCta as { href: string }).href)}
                    style={{ paddingInline: 18 }}
                  >
                    {(d.primaryCta as { label: string }).label}
                  </Link>
                ) : null}
                {d.secondaryCta ? (
                  <Link
                    className="btn"
                    href={safeCmsHref((d.secondaryCta as { href: string }).href)}
                    style={{
                      color: onDarkPhoto ? "#fff" : undefined,
                      borderColor: onDarkPhoto
                        ? "rgb(255 255 255 / .35)"
                        : undefined,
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
            {d.media === "imageSlider" ? (
              <div className="stage">
                <PhoneMockup />
                {Array.isArray(d.floatingCards) ? (
                  <>
                    <div className="floatcard" style={{ left: "-18%", top: "16%" }}>
                      <span className="stamp" style={{ width: 22, height: 22 }}>
                        <Icon name="check" />
                      </span>
                      <div>
                        <b>{(d.floatingCards as Array<{ title: string }>)[0]?.title}</b>
                        <div className="muted small">
                          {(d.floatingCards as Array<{ subtitle: string }>)[0]?.subtitle}
                        </div>
                      </div>
                    </div>
                    <div className="floatcard" style={{ right: "-4%", bottom: "22%" }}>
                      <CoinBadge symbol="USDT" />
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
            ) : d.media === "phoneMockup" ? (
              <div className="stage">
                <PhoneMockup />
                {Array.isArray(d.floatingCards) ? (
                  <>
                    <div className="floatcard" style={{ left: "-18%", top: "16%" }}>
                      <span className="stamp" style={{ width: 22, height: 22 }}>
                        <Icon name="check" />
                      </span>
                      <div>
                        <b>{(d.floatingCards as Array<{ title: string }>)[0]?.title}</b>
                        <div className="muted small">
                          {(d.floatingCards as Array<{ subtitle: string }>)[0]?.subtitle}
                        </div>
                      </div>
                    </div>
                    <div className="floatcard" style={{ right: "-4%", bottom: "22%" }}>
                      <CoinBadge symbol="USDT" />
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
      const assets = ((d.assets as string[]) ?? []).filter((c) =>
        /^[A-Za-z0-9]{1,16}$/.test(c),
      );
      const quoteCurrencies = ((d.quoteCurrencies as string[]) ?? []).filter((c) =>
        /^[A-Za-z]{2,8}$/.test(c),
      );
      return (
        <LiveRateTicker
          assets={assets.length ? assets : undefined}
          quoteCurrencies={quoteCurrencies.length ? quoteCurrencies : undefined}
        />
      );
    }

    case "rateCalculator":
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap home-rates" style={{ alignItems: "start", gap: 28 }}>
            <div className="home-rates-copy">
              <h2>{String(d.heading)}</h2>
              <p className="muted" style={{ marginTop: 10, fontSize: 15, lineHeight: 1.5, maxWidth: "42ch" }}>
                {String(d.body)}
              </p>
              <LiveRateHighlights
                rows={
                  Array.isArray(d.highlightRows) && (d.highlightRows as RateHighlightRow[]).length
                    ? (d.highlightRows as RateHighlightRow[])
                    : DEFAULT_RATE_HIGHLIGHT_ROWS
                }
              />
              {d.note ? (
                <p className="note" style={{ marginTop: 10 }}>
                  {String(d.note)}
                </p>
              ) : null}
            </div>
            <div className="home-rates-calc">
              <RateCalculator
                fromAssets={
                  Array.isArray(d.fromAssets) && (d.fromAssets as string[]).length
                    ? (d.fromAssets as string[])
                    : undefined
                }
                toCurrencies={
                  Array.isArray(d.toCurrencies) && (d.toCurrencies as string[]).length
                    ? (d.toCurrencies as string[])
                    : undefined
                }
                defaultAmount={d.defaultAmount != null ? String(d.defaultAmount) : undefined}
                ctaLabel={String(d.ctaLabel)}
                ctaHref={String(d.ctaHref)}
              />
            </div>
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
                <Link className="btn btn-ghost" href={safeCmsHref(d.linkHref)}>
                  {String(d.linkLabel)}
                </Link>
              ) : null}
            </div>
            <div className="grid4" style={{ marginTop: 20 }}>
              {(
                d.items as Array<{
                  iconKey: string;
                  title: string;
                  body: string;
                  style: string;
                  href?: string;
                }>
              ).map((item) => {
                const body = (
                  <>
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
                    {item.href ? <span className="feature-link">View endpoints</span> : null}
                  </>
                );
                const className = item.style === "plain" ? "feature card" : "feature";
                if (item.href) {
                  return (
                    <Link
                      key={item.title}
                      className={className}
                      href={safeCmsHref(item.href)}
                      style={{ ...featureStyle(item.style), textDecoration: "none", color: "inherit" }}
                    >
                      {body}
                    </Link>
                  );
                }
                return (
                  <div key={item.title} className={className} style={featureStyle(item.style)}>
                    {body}
                  </div>
                );
              })}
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
              <Link className="btn btn-primary" href={safeCmsHref(d.ctaHref)} style={{ marginTop: 32 }}>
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
                <b>Julian Hartwell</b>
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
          <LiveAssetListVisual />
        ) : null;

      const spotlightOnDark = heroBg?.tone === "dark";
      const copy = (
        <div>
          {d.eyebrowPill ? <span className="pill brand">{String(d.eyebrowPill)}</span> : null}
          <h2
            style={{
              marginTop: d.eyebrowPill ? 12 : 0,
              color: spotlightOnDark ? "#fff" : undefined,
            }}
          >
            {String(d.heading)}
          </h2>
          <p
            className={bg === "lime" && !heroBg ? undefined : "muted"}
            style={{
              marginTop: 12,
              fontSize: 18,
              color: spotlightOnDark ? "rgb(255 255 255 / .88)" : undefined,
            }}
          >
            {String(d.body)}
          </p>
          {Array.isArray(d.bullets) ? (
            <ul
              className="muted"
              style={{
                marginTop: 14,
                lineHeight: 2,
                color: spotlightOnDark ? "rgb(255 255 255 / .82)" : undefined,
              }}
            >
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
                  className={i === 0 ? "btn btn-primary" : "btn btn-ghost"}
                  href={safeCmsHref(c.href)}
                  style={
                    i > 0 && (bg === "lime" || spotlightOnDark)
                      ? {
                          borderColor: spotlightOnDark
                            ? "rgb(255 255 255 / .35)"
                            : "rgb(0 0 0 / .2)",
                          color: spotlightOnDark ? "#fff" : undefined,
                        }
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
        <div
          className={["band", heroBg ? heroPhotoClass(heroBg.tone) : ""]
            .filter(Boolean)
            .join(" ")}
          style={
            heroBg
              ? heroPhotoStyle(heroBg.src, heroBg.tone, bg, heroBg.position)
              : bandStyle(bg)
          }
        >
          <div
            className="wrap grid2"
            style={{ alignItems: heroBg ? "end" : "center", gap: 48 }}
          >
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
                      className={i === 0 ? (bg === "ink" ? "btn btn-lime" : "btn btn-primary") : "btn btn-ghost"}
                      href={safeCmsHref(c.href)}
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
      const faqItems = (d.items as Array<{ question: string; answer: string }> | undefined) ?? [];
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap grid2" style={{ gap: 48 }}>
            <div>
              <h2>{d.heading ? String(d.heading) : "Frequently asked questions"}</h2>
              {d.body ? (
                <p className="muted" style={{ marginTop: 12 }}>
                  {String(d.body)}{" "}
                  {d.helpHref ? <Link href={safeCmsHref(d.helpHref)}>help centre</Link> : null}
                </p>
              ) : null}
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

    case "askAi":
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap" style={{ maxWidth: 820 }}>
            <AskAiPanel />
          </div>
        </div>
      );

    case "pageHeader": {
      const center = Boolean(d.align === "center" || d.showSearch);
      const headerOnDark = heroBg?.tone === "dark";
      return (
        <div
          className={[
            "pagehead band",
            heroBg ? heroPhotoClass(heroBg.tone) : "",
            center ? "pagehead-center" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={
            heroBg
              ? heroPhotoStyle(heroBg.src, heroBg.tone, bg, heroBg.position)
              : bandStyle(bg)
          }
        >
          <div
            className="wrap"
            style={
              center
                ? {
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }
                : undefined
            }
          >
            <h1 style={headerOnDark ? { color: "#fff" } : undefined}>
              {String(d.heading)}
            </h1>
            {d.body ? (
              <p
                style={
                  headerOnDark
                    ? { color: "rgb(255 255 255 / .88)", maxWidth: "42rem" }
                    : undefined
                }
              >
                {String(d.body)}
              </p>
            ) : null}
            {d.showSearch ? (
              <div
                className="inputgrp help-search"
                style={{
                  maxWidth: 560,
                  width: "100%",
                  marginTop: 20,
                  marginInline: "auto",
                }}
              >
                <span className="addon" style={{ background: "var(--bg)" }}>
                  <Icon name="search" />
                </span>
                <input placeholder="Search articles…" aria-label="Search help" />
              </div>
            ) : null}
            {d.ctaLabel && d.ctaHref ? (
              <Link
                className="btn btn-primary"
                href={safeCmsHref(d.ctaHref)}
                style={{ marginTop: 24 }}
              >
                {String(d.ctaLabel)}
              </Link>
            ) : null}
          </div>
        </div>
      );
    }

    case "priceTable":
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap">
            {Boolean(d.heading || d.body) ? (
              <div style={{ marginBottom: 24, maxWidth: 520 }}>
                {d.heading ? <h2>{String(d.heading)}</h2> : null}
                {d.body ? (
                  <p className="muted" style={{ marginTop: 10 }}>
                    {String(d.body)}
                  </p>
                ) : null}
              </div>
            ) : null}
            <div className="tablewrap">
              <table className="stack">
                {(() => {
                  const rows = d.rows as Array<{ service: string; fee: string; notes: string }>;
                  const showNotes = rows.some((r) => r.notes?.trim());
                  return (
                    <>
                      <thead>
                        <tr>
                          <th>Service</th>
                          <th className="n">Fee</th>
                          {showNotes ? <th>Notes</th> : null}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.service}>
                            <td data-l="Service">{r.service}</td>
                            <td className="n" data-l="Fee">{r.fee}</td>
                            {showNotes ? <td data-l="Notes">{r.notes}</td> : null}
                          </tr>
                        ))}
                      </tbody>
                    </>
                  );
                })()}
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
      const quoteCurrencies = ((d.quoteCurrencies as string[]) ?? []).filter((c) =>
        /^[A-Za-z]{2,8}$/.test(c),
      );
      const calc = d.calculator as {
        defaultAmount?: string;
        fromAssets?: string[];
        toCurrencies?: string[];
        ctaLabel: string;
        ctaHref: string;
        note?: string;
      };
      return (
        <div className="band" style={bandStyle(bg)}>
          <div className="wrap panel2 rates-board">
            <LiveRatesTable
              assets={assets.length ? assets : undefined}
              quoteCurrencies={quoteCurrencies.length ? quoteCurrencies : undefined}
              ctaLabel={String(d.ctaLabel ?? "Trade")}
              ctaHref={String(d.ctaHref ?? "/signup")}
              calculator={calc}
            />
          </div>
        </div>
      );
    }

    case "helpCategories": {
      const helpItems =
        (d.items as Array<{ iconKey: string; title: string; subtitle: string; slug?: string }> | undefined) ??
        [];
      return <HelpCategoryHub items={helpItems} background={bg} />;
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

    case "appScreens":
      return (
        <AppScreensBand
          heading={d.heading ? String(d.heading) : undefined}
          body={d.body ? String(d.body) : undefined}
        />
      );

    case "globeMap":
      return (
        <AfricaGlobe
          eyebrow={d.eyebrow ? String(d.eyebrow) : undefined}
          heading={d.heading ? String(d.heading) : "Built for Africa. Open to the world."}
          body={d.body ? String(d.body) : undefined}
        />
      );

    default:
      if (process.env.NODE_ENV !== "production") {
        console.warn(`Unknown CMS section type: ${section.type}`);
      }
      return null;
  }
}
