import { CardNetworkLogo } from "@/components/ui/CardNetworkLogo";
import { LogoMark } from "@/components/ui/Icon";
import { HeroProductPhone } from "./HeroProductScreens";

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
  return <HeroProductPhone kind="wallet" />;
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
