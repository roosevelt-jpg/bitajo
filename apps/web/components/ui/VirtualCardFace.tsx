import type { CSSProperties } from "react";
import { CardNetworkLogo, normalizeCardNetwork } from "@/components/ui/CardNetworkLogo";
import { LogoMark } from "@/components/ui/Icon";

export type VirtualCardVariant = "premium" | "metal" | "ink";

function CardChip({ id = "chipGrad" }: { id?: string }) {
  return (
    <svg className="vcard-chip" viewBox="0 0 40 30" aria-hidden width={40} height={30}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f3e0a0" />
          <stop offset="45%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#8a6b1f" />
        </linearGradient>
      </defs>
      <rect
        x="0.5"
        y="0.5"
        width="39"
        height="29"
        rx="5"
        fill={`url(#${id})`}
        stroke="#c9a227"
        strokeWidth="0.8"
      />
      <path d="M0 10h40M0 20h40M14 0v30M26 0v30" stroke="#b8922a" strokeWidth="0.7" opacity="0.7" />
      <rect x="16" y="12" width="8" height="6" rx="1" fill="#e8c85a" opacity="0.55" />
    </svg>
  );
}

function Contactless() {
  return (
    <svg className="vcard-contactless" viewBox="0 0 24 24" aria-hidden width={22} height={22}>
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

function formatPan(pan: string) {
  const digits = pan.replace(/\D/g, "");
  if (digits.length >= 16) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)} ${digits.slice(12, 16)}`;
  }
  return pan;
}

export function VirtualCardFace({
  variant = "premium",
  network = "visa",
  pan = "4111 •••• •••• 2041",
  holder = "JULIAN HARTWELL",
  expiry = "08/28",
  tier,
  status,
  frozen,
  className,
  style,
  chipId,
}: {
  variant?: VirtualCardVariant;
  network?: string;
  pan?: string;
  holder?: string;
  expiry?: string;
  tier?: string;
  status?: string;
  frozen?: boolean;
  className?: string;
  style?: CSSProperties;
  chipId?: string;
}) {
  const scheme = normalizeCardNetwork(network);
  const metal = variant === "metal";
  const classes = [
    "vcard",
    variant === "ink" ? "ink" : "premium",
    metal ? "metal silver" : "",
    frozen ? "frozen" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} style={style}>
      <div className="vcard-watermark" aria-hidden />
      <div className="vcard-shine" aria-hidden />
      <div className="vcard-hologram" aria-hidden />
      <div className="row between">
        <span className="logo" style={{ fontSize: 18, color: metal ? undefined : "#fff" }}>
          <LogoMark size={28} /> bitajo
        </span>
        {tier || status ? (
          <span className={`vcard-tier${metal ? " gold" : ""}`}>{tier ?? status}</span>
        ) : null}
      </div>
      <div className="row between" style={{ marginTop: 8, alignItems: "center" }}>
        <div className="row" style={{ gap: 14, alignItems: "center" }}>
          <CardChip id={chipId ?? `chip-${variant}-${scheme}`} />
          <Contactless />
        </div>
        <CardNetworkLogo network={scheme} height={scheme === "mastercard" ? 26 : 18} />
      </div>
      <div className="pan">{formatPan(pan)}</div>
      <div className="row between small vcard-footer">
        <span>
          <small className="vcard-label">Cardholder</small>
          {holder}
        </span>
        <span>
          <small className="vcard-label">Exp</small>
          {expiry}
        </span>
      </div>
    </div>
  );
}
