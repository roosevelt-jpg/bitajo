"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { BjCard } from "@/components/ui/BjCard";
import { CoinBadge } from "@/components/ui/CoinBadge";
import { giftCardArtForBrand } from "@/lib/gift-card-art";

export type HeroMockupKind =
  | "wallet"
  | "rates"
  | "card"
  | "giftcards"
  | "crypto"
  | "signup"
  | "send";

export const HERO_MOCKUP_KINDS: HeroMockupKind[] = [
  "wallet",
  "rates",
  "card",
  "giftcards",
  "crypto",
  "signup",
  "send",
];

const TX_FEED = [
  { title: "GH₵7,700 sent", sub: "MTN MoMo · just now" },
  { title: "$120.00 received", sub: "USD account · 1 min ago" },
  { title: "0.012 ETH bought", sub: "Market · 2 min ago" },
  { title: "₦48,200 paid", sub: "DSTV · 3 min ago" },
];

function PhoneChrome({ children }: { children: ReactNode }) {
  return (
    <div className="phone hero-product-phone">
      <div className="notch" />
      <div className="scr">
        <div className="sb">
          <span>9:41</span>
          <span>●●● 5G</span>
        </div>
        {children}
      </div>
    </div>
  );
}

function MotionText({ children }: { children: string }) {
  return (
    <span className="screen-motion">
      <span>{children}</span>
    </span>
  );
}

function StatusRow({ name, initials }: { name: string; initials: string }) {
  return (
    <div className="row between">
      <div className="row" style={{ gap: 8 }}>
        <span className="avatar" style={{ width: 30, height: 30, fontSize: 11 }}>
          {initials}
        </span>
        <b>
          <MotionText>{`Hi, ${name}`}</MotionText>
        </b>
      </div>
      <Icon name="bell" />
    </div>
  );
}

export function WalletScreen() {
  const [tx, setTx] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = window.setInterval(() => setTx((i) => (i + 1) % TX_FEED.length), 2200);
    return () => window.clearInterval(id);
  }, []);
  const current = TX_FEED[tx]!;
  return (
      <div style={{ padding: "8px 8px", display: "grid", gap: 8, position: "relative" }}>
      <StatusRow name="Julian" initials="JH" />
      <div className="balance" style={{ padding: 16, borderRadius: 20 }}>
        <div style={{ fontSize: 9, opacity: 0.8 }}>Total balance</div>
        <div style={{ font: "800 16px/1.1 var(--display)" }}>$4,286.40</div>
        <div style={{ fontSize: 8, opacity: 0.8 }}>
          <MotionText>≈ ₵66,440 · ₦6,849,667</MotionText>
        </div>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4,1fr)",
          gap: 6,
          textAlign: "center",
          fontSize: 11,
          fontWeight: 600,
        }}
      >
        {(
          [
            ["Buy", "plus"],
            ["Sell", "minus"],
            ["Send", "send"],
            ["Swap", "swap"],
          ] as const
        ).map(([label, icon]) => (
          <div key={label}>
            <div
              style={{
                height: 38,
                borderRadius: 12,
                background: "var(--surface)",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Icon name={icon} />
            </div>
            {label}
          </div>
        ))}
      </div>
      <div style={{ fontWeight: 700 }}>Assets</div>
      <div className="list" style={{ fontSize: 12 }}>
        <div className="li" style={{ padding: "7px 0" }}>
          <CoinBadge symbol="USDT" />
          <div className="grow">
            <div className="t"><MotionText>USDT</MotionText></div>
            <div className="s"><MotionText>2,140.00 available</MotionText></div>
          </div>
          <b className="num">$2,140.00</b>
        </div>
        <div className="li" style={{ padding: "7px 0" }}>
          <CoinBadge symbol="BTC" />
          <div className="grow">
            <div className="t"><MotionText>Bitcoin</MotionText></div>
            <div className="s"><MotionText>0.0182 BTC</MotionText></div>
          </div>
          <b className="num">$1,754.84</b>
        </div>
        <div className="li" style={{ padding: "7px 0" }}>
          <span className="coin sm c-usd"><span className="coin-glyph">$</span></span>
          <div className="grow">
            <div className="t"><MotionText>USD account</MotionText></div>
            <div className="s"><MotionText>Virtual account</MotionText></div>
          </div>
          <b className="num">$391.56</b>
        </div>
        <div className="li" style={{ padding: "7px 0" }}>
          <span className="coin sm" style={{ background: "#e8f5e9", color: "#1b5e20" }}>
            <span className="coin-glyph">₵</span>
          </span>
          <div className="grow">
            <div className="t"><MotionText>Cedis</MotionText></div>
            <div className="s"><MotionText>GHS wallet</MotionText></div>
          </div>
          <b className="num">₵3,210.00</b>
        </div>
      </div>
      <div className="hero-tx-feed">
        <div className="hero-tx" key={current.title}>
          <b>{current.title}</b>
          <div className="muted">{current.sub}</div>
        </div>
      </div>
    </div>
  );
}

export function SignupScreen() {
  const [line, setLine] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = window.setInterval(() => setLine((n) => (n + 1) % 3), 2000);
    return () => window.clearInterval(id);
  }, []);
  const lines = [
    "Verify your phone, then bind this device.",
    "Email and phone stay on this device.",
    "Continue when the code arrives.",
  ];
  return (
    <div style={{ padding: "12px 10px", display: "grid", gap: 8 }}>
      <b style={{ font: "800 13px/1.1 var(--display)" }}>Create account</b>
      <p className="muted" style={{ fontSize: 9, margin: 0 }}>
        <MotionText>{lines[line]!}</MotionText>
      </p>
      <label className="f">
        Email
        <input readOnly value="ama@email.com" />
      </label>
      <label className="f">
        Phone
        <input readOnly value="+233 24 000 1122" />
      </label>
      <div className="btn btn-primary" style={{ width: "100%" }}>
        Continue
      </div>
    </div>
  );
}

export function SendScreen() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % 3), 1800);
    return () => window.clearInterval(id);
  }, []);
  const labels = ["Preparing", "Sending", "Delivered"];
  return (
    <div style={{ padding: "12px 10px", display: "grid", gap: 8 }}>
      <b style={{ font: "800 13px/1.1 var(--display)" }}>Send</b>
      <div className="card soft" style={{ padding: 8 }}>
        <div className="small muted"><MotionText>To MTN MoMo</MotionText></div>
        <div className="num" style={{ font: "800 16px/1.1 var(--display)" }}>
          GH₵7,700
        </div>
      </div>
      <div className="pill up"><MotionText>{labels[step]!}</MotionText></div>
    </div>
  );
}

export function RatesScreen() {
  return (
    <div style={{ padding: "14px 16px", display: "grid", gap: 12 }}>
      <div className="row between">
        <b style={{ font: "800 18px/1.1 var(--display)" }}>Convert</b>
        <span className="pill up" style={{ fontSize: 11 }}>
          Live
        </span>
      </div>
      <div
        className="card soft"
        style={{ padding: 14, borderRadius: 16, display: "1px solid var(--line)" }}
      >
        <div className="small muted">You send</div>
        <div className="row between" style={{ marginTop: 6, alignItems: "baseline" }}>
          <b className="num" style={{ font: "800 26px/1 var(--display)" }}>
            500
          </b>
          <span className="row" style={{ gap: 6, fontWeight: 700 }}>
            <CoinBadge symbol="USDT" /> USDT
          </span>
        </div>
      </div>
      <div style={{ textAlign: "center" }}>
        <Icon name="swap" />
      </div>
      <div
        className="card soft"
        style={{
          padding: 14,
          borderRadius: 16,
          border: "1px solid var(--line)",
          background: "var(--brand-soft, #eef0ff)",
        }}
      >
        <div className="small muted">You receive</div>
        <div className="row between" style={{ marginTop: 6, alignItems: "baseline" }}>
          <b className="num" style={{ font: "800 26px/1 var(--display)", color: "var(--brand)" }}>
            ₵7,660.00
          </b>
          <span style={{ fontWeight: 700 }}>GHS</span>
        </div>
      </div>
      <div className="list" style={{ fontSize: 12 }}>
        <div className="li" style={{ padding: "8px 0" }}>
          <span className="coin sm c-usdt"><span className="coin-glyph">T</span></span>
          <div className="grow">
            <div className="t">USDT → Cedis</div>
            <div className="s">TRC20 · fee included</div>
          </div>
          <b className="num">₵15.32</b>
        </div>
        <div className="li" style={{ padding: "8px 0" }}>
          <span className="coin sm c-usdt"><span className="coin-glyph">T</span></span>
          <div className="grow">
            <div className="t">USDT → Naira</div>
            <div className="s">TRC20 · fee included</div>
          </div>
          <b className="num">₦1,585.22</b>
        </div>
        <div className="li" style={{ padding: "8px 0" }}>
          <span className="coin sm c-usd"><span className="coin-glyph">$</span></span>
          <div className="grow">
            <div className="t">USD → Cedis</div>
            <div className="s">ACH / wire</div>
          </div>
          <b className="num">₵15.40</b>
        </div>
      </div>
      <div
        style={{
          marginTop: 4,
          padding: "10px 12px",
          borderRadius: 14,
          background: "var(--lime)",
          color: "#0b0d17",
          fontWeight: 700,
          fontSize: 13,
          textAlign: "center",
        }}
      >
        Lock rate · 28s left
      </div>
    </div>
  );
}

export function CardScreen() {
  return (
    <div style={{ padding: "8px 8px", display: "grid", gap: 8 }}>
      <div className="row between">
        <b style={{ font: "800 12px/1.1 var(--display)" }}>Cards</b>
        <span className="pill lime" style={{ fontSize: 8 }}>
          Virtual
        </span>
      </div>
      <BjCard
        theme="cobalt"
        label="Virtual"
        pan="5399 8812 4410 2041"
        name="JULIAN H."
        exp="08/28"
        bal="$842.50"
        flipped={false}
        style={{ width: "100%", maxWidth: "100%" }}
      />
      <div className="row between" style={{ fontSize: 8 }}>
        <span className="muted">Available</span>
        <b className="num">$842.50</b>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 4,
          textAlign: "center",
          fontSize: 8,
          fontWeight: 600,
        }}
      >
        {["Freeze", "Fund", "Details"].map((label) => (
          <div
            key={label}
            style={{
              padding: "5px 2px",
              borderRadius: 8,
              background: "var(--surface)",
            }}
          >
            {label}
          </div>
        ))}
      </div>
      <div className="list" style={{ fontSize: 8 }}>
        <div className="li" style={{ padding: "5px 0" }}>
          <span className="stamp" style={{ width: 18, height: 18, fontSize: 8 }}>
            N
          </span>
          <div className="grow">
            <div className="t"><MotionText>Netflix</MotionText></div>
            <div className="s"><MotionText>Today · USD card</MotionText></div>
          </div>
          <b className="num">-$15.99</b>
        </div>
        <div className="li" style={{ padding: "5px 0" }}>
          <span className="stamp" style={{ width: 18, height: 18, fontSize: 8 }}>
            A
          </span>
          <div className="grow">
            <div className="t"><MotionText>Apple.com</MotionText></div>
            <div className="s"><MotionText>Yesterday · USD card</MotionText></div>
          </div>
          <b className="num">-$29.00</b>
        </div>
      </div>
    </div>
  );
}

export function GiftCardsScreen() {
  return (
    <div style={{ padding: "14px 16px", display: "grid", gap: 12 }}>
      <div className="row between">
        <b style={{ font: "800 18px/1.1 var(--display)" }}>Gift cards & bills</b>
        <Icon name="gift" />
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 8,
        }}
      >
        {[
          { name: "Amazon", amt: "$100" },
          { name: "Apple", amt: "$50" },
          { name: "Steam", amt: "$25" },
          { name: "Google Play", amt: "$40" },
        ].map((g) => {
          const art = giftCardArtForBrand(g.name);
          return (
            <div
              key={g.name}
              style={{
                borderRadius: 12,
                padding: 10,
                background: art.accent,
                color: "#fff",
                minHeight: 72,
                display: "grid",
                alignContent: "space-between",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={art.src} alt="" width={22} height={22} style={{ filter: "brightness(0) invert(1)" }} />
              <span style={{ fontSize: 12, opacity: 0.9 }}>{g.amt} · sell</span>
            </div>
          );
        })}
      </div>
      <div style={{ fontWeight: 700, marginTop: 4 }}>Pay bills</div>
      <div className="list" style={{ fontSize: 12 }}>
        <div className="li" style={{ padding: "8px 0" }}>
          <span className="stamp" style={{ width: 32, height: 32, background: "#ffcc00", color: "#0b0d17" }}>
            M
          </span>
          <div className="grow">
            <div className="t">MTN MoMo</div>
            <div className="s">Airtime · Ghana</div>
          </div>
          <b className="num">₵20</b>
        </div>
        <div className="li" style={{ padding: "8px 0" }}>
          <span className="stamp" style={{ width: 32, height: 32, background: "#e60000", color: "#fff" }}>
            A
          </span>
          <div className="grow">
            <div className="t">AirtelTigo</div>
            <div className="s">Data · 5GB</div>
          </div>
          <b className="num">₵35</b>
        </div>
        <div className="li" style={{ padding: "8px 0" }}>
          <span className="stamp" style={{ width: 32, height: 32, background: "#2433ff", color: "#fff" }}>
            E
          </span>
          <div className="grow">
            <div className="t">ECG prepaid</div>
            <div className="s">Electricity</div>
          </div>
          <b className="num">₵80</b>
        </div>
      </div>
    </div>
  );
}

export function CryptoScreen() {
  return (
    <div style={{ padding: "14px 16px", display: "grid", gap: 12 }}>
      <div className="row between">
        <b style={{ font: "800 18px/1.1 var(--display)" }}>Markets</b>
        <span className="pill up" style={{ fontSize: 11 }}>
          24h
        </span>
      </div>
      <div className="list" style={{ fontSize: 12 }}>
        {[
          { sym: "BTC", glyph: "₿", cls: "c-btc", name: "Bitcoin", px: "$96,420", ch: "+2.4%" },
          { sym: "ETH", glyph: "Ξ", cls: "c-eth", name: "Ethereum", px: "$3,512", ch: "+1.1%" },
          { sym: "USDT", glyph: "T", cls: "c-usdt", name: "Tether", px: "$1.00", ch: "0.0%" },
          { sym: "SOL", glyph: "S", cls: "c-sol", name: "Solana", px: "$178.40", ch: "+3.8%" },
          { sym: "BNB", glyph: "B", cls: "c-bnb", name: "BNB", px: "$612.10", ch: "-0.4%" },
        ].map((a) => (
          <div key={a.sym} className="li" style={{ padding: "9px 0" }}>
            <CoinBadge symbol={a.sym} />
            <div className="grow">
              <div className="t">{a.name}</div>
              <div className="s">{a.sym}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <b className="num">{a.px}</b>
              <div className={a.ch.startsWith("-") ? "down small" : "up small"}>{a.ch}</div>
            </div>
          </div>
        ))}
      </div>
      <div
        className="card soft"
        style={{ padding: 12, borderRadius: 14, border: "1px solid var(--line)", fontSize: 12 }}
      >
        <div className="row between">
          <span className="muted">Cash out to MoMo</span>
          <b>₵7,700</b>
        </div>
        <div className="row between" style={{ marginTop: 6 }}>
          <span className="muted">From USDT</span>
          <b className="num">503.00 T</b>
        </div>
      </div>
    </div>
  );
}

export function HeroMockupScreen({ kind }: { kind: HeroMockupKind }) {
  switch (kind) {
    case "rates":
      return <RatesScreen />;
    case "card":
      return <CardScreen />;
    case "giftcards":
      return <GiftCardsScreen />;
    case "crypto":
      return <CryptoScreen />;
    case "signup":
      return <SignupScreen />;
    case "send":
      return <SendScreen />;
    case "wallet":
    default:
      return <WalletScreen />;
  }
}

export function HeroProductPhone({ kind }: { kind: HeroMockupKind }) {
  return (
    <PhoneChrome>
      <HeroMockupScreen kind={kind} />
    </PhoneChrome>
  );
}

/** Map legacy / CMS image URLs and captions to a product mockup kind. */
export function inferHeroMockup(slide: {
  mockup?: string;
  src?: string;
  caption?: string;
  alt?: string;
}): HeroMockupKind | null {
  const explicit = String(slide.mockup ?? "").toLowerCase();
  if ((HERO_MOCKUP_KINDS as string[]).includes(explicit)) {
    return explicit as HeroMockupKind;
  }

  const hay = `${slide.src ?? ""} ${slide.caption ?? ""} ${slide.alt ?? ""}`.toLowerCase();
  if (/home_hero_phone|wallet|balance|cedis\/naira in one/.test(hay)) return "wallet";
  if (/card_hero|virtual.?usd.?card|virtual card|cards?/.test(hay) && !/gift/.test(hay)) return "card";
  if (/home_hero_rates|coin_usdt|usdt|cedis|naira|rate|convert|momo/.test(hay) && !/gift|bill/.test(hay)) {
    return "rates";
  }
  if (/home_hero_gift|giftcard|gift card|bills?|amazon|airtime/.test(hay)) return "giftcards";
  if (/home_hero_crypto|coin_btc|crypto|markets|bitcoin/.test(hay)) return "crypto";
  if (/phone|placeholder/.test(hay)) return "wallet";
  return null;
}
