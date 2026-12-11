import type { ReactNode } from "react";
import { CardNetworkLogo } from "@/components/ui/CardNetworkLogo";
import { Icon, LogoMark } from "@/components/ui/Icon";

export type HeroMockupKind = "wallet" | "rates" | "card" | "giftcards" | "crypto";

export const HERO_MOCKUP_KINDS: HeroMockupKind[] = [
  "wallet",
  "rates",
  "card",
  "giftcards",
  "crypto",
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

function StatusRow({ name, initials }: { name: string; initials: string }) {
  return (
    <div className="row between">
      <div className="row" style={{ gap: 8 }}>
        <span className="avatar" style={{ width: 30, height: 30, fontSize: 11 }}>
          {initials}
        </span>
        <b>Hi, {name}</b>
      </div>
      <Icon name="bell" />
    </div>
  );
}

export function WalletScreen() {
  return (
    <div style={{ padding: "14px 16px", display: "grid", gap: 12 }}>
      <StatusRow name="Julian" initials="JH" />
      <div className="balance" style={{ padding: 16, borderRadius: 20 }}>
        <div style={{ fontSize: 12, opacity: 0.8 }}>Total balance</div>
        <div style={{ font: "800 28px/1.1 var(--display)" }}>$4,286.40</div>
        <div style={{ fontSize: 12, opacity: 0.8 }}>≈ ₵66,440 · ₦6,849,667</div>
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
          <span className="coin sm c-usdt"><span className="coin-glyph">T</span></span>
          <div className="grow">
            <div className="t">USDT</div>
            <div className="s">2,140.00</div>
          </div>
          <b className="num">$2,140.00</b>
        </div>
        <div className="li" style={{ padding: "7px 0" }}>
          <span className="coin sm c-btc"><span className="coin-glyph">₿</span></span>
          <div className="grow">
            <div className="t">Bitcoin</div>
            <div className="s">0.0182</div>
          </div>
          <b className="num">$1,754.84</b>
        </div>
        <div className="li" style={{ padding: "7px 0" }}>
          <span className="coin sm c-usd"><span className="coin-glyph">$</span></span>
          <div className="grow">
            <div className="t">USD account</div>
            <div className="s">Virtual account</div>
          </div>
          <b className="num">$391.56</b>
        </div>
        <div className="li" style={{ padding: "7px 0" }}>
          <span className="coin sm" style={{ background: "#e8f5e9", color: "#1b5e20" }}>
            <span className="coin-glyph">₵</span>
          </span>
          <div className="grow">
            <div className="t">Cedis</div>
            <div className="s">GHS wallet</div>
          </div>
          <b className="num">₵3,210.00</b>
        </div>
      </div>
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
            <span className="coin sm c-usdt"><span className="coin-glyph">T</span></span> USDT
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

function CardChip() {
  return (
    <svg className="vcard-chip" viewBox="0 0 40 30" aria-hidden width={36} height={27}>
      <rect x="0.5" y="0.5" width="39" height="29" rx="5" fill="url(#heroChipGrad)" stroke="#c9a227" strokeWidth="0.8" />
      <path d="M0 10h40M0 20h40M14 0v30M26 0v30" stroke="#b8922a" strokeWidth="0.7" opacity="0.7" />
      <defs>
        <linearGradient id="heroChipGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f3e0a0" />
          <stop offset="45%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#8a6b1f" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function CardScreen() {
  return (
    <div style={{ padding: "14px 16px", display: "grid", gap: 14 }}>
      <div className="row between">
        <b style={{ font: "800 18px/1.1 var(--display)" }}>Cards</b>
        <span className="pill lime" style={{ fontSize: 11 }}>
          Premium
        </span>
      </div>
      <div
        className="vcard premium"
        style={{
          width: "100%",
          maxWidth: "100%",
          transform: "none",
          margin: 0,
          minHeight: 168,
        }}
      >
        <div className="vcard-watermark" aria-hidden />
        <div className="vcard-shine" aria-hidden />
        <div className="row between">
          <span className="logo" style={{ color: "#fff", fontSize: 16 }}>
            <LogoMark size={24} /> bitajo
          </span>
          <span className="vcard-tier">Virtual</span>
        </div>
        <div className="row between" style={{ marginTop: 10, alignItems: "center" }}>
          <CardChip />
          <CardNetworkLogo network="visa" height={16} />
        </div>
        <div className="pan" style={{ marginTop: 14, fontSize: 13, letterSpacing: "0.1em" }}>
          4111&nbsp;••••&nbsp;••••&nbsp;2041
        </div>
        <div className="row between small vcard-footer">
          <span>
            <small className="vcard-label">Cardholder</small>
            JULIAN H.
          </span>
          <span>
            <small className="vcard-label">Exp</small>
            08/28
          </span>
        </div>
      </div>
      <div className="row between" style={{ fontSize: 12 }}>
        <span className="muted">Available</span>
        <b className="num">$842.50</b>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 8,
          textAlign: "center",
          fontSize: 11,
          fontWeight: 600,
        }}
      >
        {["Freeze", "Fund", "Details"].map((label) => (
          <div
            key={label}
            style={{
              padding: "10px 6px",
              borderRadius: 12,
              background: "var(--surface)",
            }}
          >
            {label}
          </div>
        ))}
      </div>
      <div className="list" style={{ fontSize: 12 }}>
        <div className="li" style={{ padding: "8px 0" }}>
          <span className="stamp" style={{ width: 32, height: 32, fontSize: 12 }}>
            N
          </span>
          <div className="grow">
            <div className="t">Netflix</div>
            <div className="s">Today · USD</div>
          </div>
          <b className="num">-$15.99</b>
        </div>
        <div className="li" style={{ padding: "8px 0" }}>
          <span className="stamp" style={{ width: 32, height: 32, fontSize: 12 }}>
            A
          </span>
          <div className="grow">
            <div className="t">Apple.com</div>
            <div className="s">Yesterday · USD</div>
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
          { name: "Amazon", amt: "$100", tone: "#ff9900" },
          { name: "Apple", amt: "$50", tone: "#111111" },
          { name: "Steam", amt: "$25", tone: "#1b2838" },
          { name: "Google", amt: "$40", tone: "#4285f4" },
        ].map((g) => (
          <div
            key={g.name}
            style={{
              borderRadius: 16,
              padding: 12,
              background: g.tone,
              color: "#fff",
              minHeight: 78,
              display: "grid",
              alignContent: "space-between",
            }}
          >
            <b style={{ fontSize: 13 }}>{g.name}</b>
            <span style={{ fontSize: 12, opacity: 0.9 }}>{g.amt} · sell</span>
          </div>
        ))}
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
            <span className={`coin sm ${a.cls}`}>{a.glyph}</span>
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
