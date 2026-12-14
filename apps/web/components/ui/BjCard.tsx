"use client";

import { useId, useState, type CSSProperties } from "react";
import { LogoMark } from "@/components/ui/Icon";

export type BjCardTheme = "cobalt" | "metal" | "lime" | "aurora" | "pearl" | "terminated";

function Chip() {
  const id = useId().replace(/:/g, "");
  return (
    <svg className="chip" viewBox="0 0 54 40" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbeec0" />
          <stop offset=".45" stopColor="#d8b45c" />
          <stop offset=".7" stopColor="#b48a2e" />
          <stop offset="1" stopColor="#f1d98c" />
        </linearGradient>
      </defs>
      <rect x=".5" y=".5" width="53" height="39" rx="7" fill={`url(#${id})`} stroke="#7a5a14" strokeOpacity=".45" />
      <g fill="none" stroke="#6b4e10" strokeOpacity=".5" strokeWidth="1.2">
        <path d="M0 13.5h16M0 26.5h16M38 13.5h16M38 26.5h16M16 0v40M38 0v40" />
        <rect x="16" y="9" width="22" height="22" rx="5" />
      </g>
    </svg>
  );
}

function Network({ net }: { net: "visa" | "mc" }) {
  if (net === "mc") {
    return (
      <span className="mc" aria-label="Mastercard">
        <i />
        <i />
      </span>
    );
  }
  return (
    <span className="visa" aria-label="Visa">
      VISA
    </span>
  );
}

export function BjCard({
  theme = "cobalt",
  label = "Virtual",
  pan,
  last4,
  name = "Cardholder",
  bal,
  net = "visa",
  exp = "09/29",
  cvv,
  frozen,
  flipped,
  className,
  style,
  billing = "Accra, Ghana",
}: {
  theme?: BjCardTheme;
  label?: string;
  pan?: string;
  last4?: string;
  name?: string;
  bal?: string;
  net?: "visa" | "mc";
  exp?: string;
  cvv?: string;
  frozen?: boolean;
  flipped?: boolean;
  className?: string;
  style?: CSSProperties;
  billing?: string;
}) {
  const digits = (pan ?? "").replace(/\D/g, "");
  const tail = last4 ?? (digits.length >= 4 ? digits.slice(-4) : "2041");
  const displayPan = pan ?? `•••• •••• •••• ${tail}`;
  const [internalFlip, setInternalFlip] = useState(false);
  const isFlipped = flipped ?? internalFlip;

  return (
    <div
      className={["bjcard", isFlipped ? "flipped" : "", frozen ? "frozen" : "", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      data-theme={theme}
      style={style}
      role="img"
      aria-label={`${label} card ending ${tail}`}
      onClick={flipped === undefined ? () => setInternalFlip((v) => !v) : undefined}
    >
      <div className="flip">
        <div className="face front">
          <svg className="wm" viewBox="0 0 40 40" aria-hidden>
            <path d="M12 9h9.5a6 6 0 0 1 3.7 10.7A6.6 6.6 0 0 1 22 31H12z" fill="currentColor" />
          </svg>
          <div className="top">
            <span className="brandmk">
              <LogoMark size={22} /> bitajo
            </span>
            <span className="lbl">{label}</span>
          </div>
          <div className="mid">
            <Chip />
            <svg className="nfc" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M7 8.5a5 5 0 0 1 0 7M10.5 6a9 9 0 0 1 0 12M14 3.5a13 13 0 0 1 0 17" />
            </svg>
          </div>
          <div className="bot">
            <div className="meta">
              {bal ? <span className="bal">{bal}</span> : null}
              <small>{name}</small>
              <b>•• {tail}</b>
            </div>
            <Network net={net} />
          </div>
        </div>
        <div className="face back">
          <div className="row2">
            <span className="brandmk">
              <LogoMark size={18} /> bitajo
            </span>
            <span className="tmr">Card details</span>
          </div>
          <div className="row2">
            <div className="fld">
              <small>Card number</small>
              <b>{displayPan}</b>
            </div>
          </div>
          <div className="row2">
            <div className="fld">
              <small>Expiry</small>
              <b>{exp}</b>
            </div>
            {cvv ? (
              <div className="fld">
                <small>CVV</small>
                <b>{cvv}</b>
              </div>
            ) : null}
          </div>
          <div className="row2">
            <div className="fld">
              <small>Billing address</small>
              <b style={{ fontSize: "3.4cqw", letterSpacing: 0 }}>{billing}</b>
            </div>
            <Network net={net} />
          </div>
        </div>
      </div>
      <div className="frost">
        <div>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 2v20M4.9 6l14.2 12M4.9 18L19.1 6M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5" />
          </svg>
          <div>Frozen</div>
        </div>
      </div>
    </div>
  );
}
