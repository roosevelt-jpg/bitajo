import { CardNetworkLogo } from "@/components/ui/CardNetworkLogo";
import { Icon, LogoMark } from "@/components/ui/Icon";

const CARDHOLDER = "JULIAN HARTWELL";

function CardChip() {
  return (
    <svg className="vcard-chip" viewBox="0 0 40 30" aria-hidden>
      <rect x="0.5" y="0.5" width="39" height="29" rx="5" fill="url(#chipGrad)" stroke="#c9a227" strokeWidth="0.8" />
      <path d="M0 10h40M0 20h40M14 0v30M26 0v30" stroke="#b8922a" strokeWidth="0.7" opacity="0.7" />
      <defs>
        <linearGradient id="chipGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f3e0a0" />
          <stop offset="45%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#8a6b1f" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Contactless() {
  return (
    <svg className="vcard-contactless" viewBox="0 0 24 24" aria-hidden>
      <path
        d="M8 8c2.2 2.2 2.2 5.8 0 8M11 5.5c3.6 3.6 3.6 9.4 0 13M14 3c5 5 5 13 0 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PhoneMockup() {
  return (
    <div className="phone">
      <div className="notch" />
      <div className="scr">
        <div className="sb">
          <span>9:41</span>
          <span>●●● 5G</span>
        </div>
        <div style={{ padding: "14px 16px", display: "grid", gap: 12 }}>
          <div className="row between">
            <div className="row" style={{ gap: 8 }}>
              <span className="avatar" style={{ width: 30, height: 30, fontSize: 11 }}>
                JH
              </span>
              <b>Hi, Julian</b>
            </div>
            <Icon name="bell" />
          </div>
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
            {["Buy", "Sell", "Send", "Swap"].map((label) => (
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
                  <Icon
                    name={
                      label === "Buy"
                        ? "plus"
                        : label === "Sell"
                          ? "minus"
                          : label.toLowerCase()
                    }
                  />
                </div>
                {label}
              </div>
            ))}
          </div>
          <div style={{ fontWeight: 700 }}>Assets</div>
          <div className="list" style={{ fontSize: 12 }}>
            <div className="li" style={{ padding: "7px 0" }}>
              <span className="coin sm c-usdt">T</span>
              <div className="grow">
                <div className="t">USDT</div>
                <div className="s">2,140.00</div>
              </div>
              <b className="num">$2,140.00</b>
            </div>
            <div className="li" style={{ padding: "7px 0" }}>
              <span className="coin sm c-btc">₿</span>
              <div className="grow">
                <div className="t">Bitcoin</div>
                <div className="s">0.0182</div>
              </div>
              <b className="num">$1,754.84</b>
            </div>
            <div className="li" style={{ padding: "7px 0" }}>
              <span className="coin sm c-usd">$</span>
              <div className="grow">
                <div className="t">USD account</div>
                <div className="s">Virtual account</div>
              </div>
              <b className="num">$391.56</b>
            </div>
          </div>
        </div>
      </div>
      <span style={{ display: "none" }}>
        <LogoMark />
      </span>
    </div>
  );
}

export function VirtualCardsVisual() {
  return (
    <div className="vcards-stage">
      <div className="vcard premium" style={{ transform: "rotate(-6deg)" }}>
        <div className="vcard-watermark" aria-hidden />
        <div className="vcard-shine" aria-hidden />
        <div className="row between">
          <span className="logo" style={{ color: "#fff", fontSize: 18 }}>
            <LogoMark size={28} /> bitajo
          </span>
          <span className="vcard-tier">Premium</span>
        </div>
        <div className="row between" style={{ marginTop: 8, alignItems: "center" }}>
          <div className="row" style={{ gap: 14, alignItems: "center" }}>
            <CardChip />
            <Contactless />
          </div>
          <CardNetworkLogo network="visa" height={18} />
        </div>
        <div className="pan">4111 •••• •••• 2041</div>
        <div className="row between small vcard-footer">
          <span>
            <small className="vcard-label">Cardholder</small>
            {CARDHOLDER}
          </span>
        </div>
      </div>
      <div className="vcard premium metal silver vcards-offset">
        <div className="vcard-watermark" aria-hidden />
        <div className="vcard-shine" aria-hidden />
        <div className="row between">
          <span className="logo" style={{ fontSize: 18 }}>
            <LogoMark size={28} /> bitajo
          </span>
          <span className="vcard-tier gold">Silver</span>
        </div>
        <div className="row between" style={{ marginTop: 8, alignItems: "center" }}>
          <div className="row" style={{ gap: 14, alignItems: "center" }}>
            <CardChip />
            <Contactless />
          </div>
          <CardNetworkLogo network="mastercard" height={26} />
        </div>
        <div className="pan">5399 •••• •••• 7720</div>
        <div className="row between small vcard-footer">
          <span>
            <small className="vcard-label">Cardholder</small>
            {CARDHOLDER}
          </span>
        </div>
      </div>
    </div>
  );
}
