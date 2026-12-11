export type CardNetwork =
  | "visa"
  | "mastercard"
  | "amex"
  | "american_express"
  | "discover"
  | "unionpay"
  | "unknown";

/** Normalize API / UI brand strings to a card-network key. */
export function normalizeCardNetwork(input?: string | null): CardNetwork {
  const raw = (input ?? "").trim().toLowerCase().replace(/[\s_-]+/g, "");
  if (!raw) return "unknown";
  if (raw.includes("master") || raw === "mc") return "mastercard";
  if (raw.includes("visa")) return "visa";
  if (raw.includes("amex") || raw.includes("americanexpress")) return "amex";
  if (raw.includes("discover")) return "discover";
  if (raw.includes("union") || raw.includes("cup")) return "unionpay";
  if (/^5|^2/.test(raw)) return "mastercard";
  if (/^4/.test(raw)) return "visa";
  if (/^3/.test(raw)) return "amex";
  if (/^6/.test(raw)) return "discover";
  return "unknown";
}

/**
 * Infer network from a leading BIN / first digit when brand is missing.
 * Uses only the first digit of a PAN/token hint — never a full account number.
 */
export function networkFromBinHint(hint?: string | null): CardNetwork {
  const digits = (hint ?? "").replace(/\D/g, "");
  if (!digits) return "unknown";
  const d = digits[0];
  if (d === "4") return "visa";
  if (d === "5" || d === "2") return "mastercard";
  if (d === "3") return "amex";
  if (d === "6") return "discover";
  return "unknown";
}

export function CardNetworkLogo({
  network,
  className,
  height = 28,
  title,
}: {
  network?: string | null;
  className?: string;
  height?: number;
  /** Accessible name; defaults from network. */
  title?: string;
}) {
  const key = normalizeCardNetwork(network);
  const label =
    title ??
    (
      {
        visa: "Visa",
        mastercard: "Mastercard",
        amex: "American Express",
        american_express: "American Express",
        discover: "Discover",
        unionpay: "UnionPay",
        unknown: "Card network",
      } as const
    )[key];

  const common = {
    className: `vcard-network-logo${className ? ` ${className}` : ""}`,
    role: "img" as const,
    "aria-label": label,
    focusable: false as const,
  };

  if (key === "visa") {
    // Wordmark paths adapted from aaronfagan/svg-credit-card-payment-icons (flat/visa).
    const w = Math.round(height * (780 / 220));
    return (
      <svg {...common} width={w} height={height} viewBox="60 140 660 230">
        <path
          fill="currentColor"
          d="M489.823 143.111C442.988 143.111 401.134 167.393 401.134 212.256C401.134 263.706 475.364 267.259 475.364 293.106C475.364 303.989 462.895 313.731 441.6 313.731C411.377 313.731 388.789 300.119 388.789 300.119L379.123 345.391C379.123 345.391 405.145 356.889 439.692 356.889C490.898 356.889 531.19 331.415 531.19 285.784C531.19 231.419 456.652 227.971 456.652 203.981C456.652 195.455 466.887 186.114 488.122 186.114C512.081 186.114 531.628 196.014 531.628 196.014L541.087 152.289C541.087 152.289 519.818 143.111 489.823 143.111ZM61.3294 146.411L60.1953 153.011C60.1953 153.011 79.8988 156.618 97.645 163.814C120.495 172.064 122.122 176.868 125.971 191.786L167.905 353.486H224.118L310.719 146.411H254.635L198.989 287.202L176.282 167.861C174.199 154.203 163.651 146.411 150.74 146.411H61.3294ZM333.271 146.411L289.275 353.486H342.756L386.598 146.411H333.271ZM631.554 146.411C618.658 146.411 611.825 153.318 606.811 165.386L528.458 353.486H584.542L595.393 322.136H663.72L670.318 353.486H719.805L676.633 146.411H631.554ZM638.848 202.356L655.473 280.061H610.935L638.848 202.356Z"
        />
      </svg>
    );
  }

  if (key === "mastercard") {
    const w = Math.round(height * (52 / 32));
    return (
      <svg {...common} width={w} height={height} viewBox="0 0 52 32">
        <circle cx="20" cy="16" r="12" fill="#EB001B" />
        <circle cx="32" cy="16" r="12" fill="#F79E1B" />
        <path
          fill="#FF5F00"
          d="M26 7.2a12 12 0 0 0-4.2 8.8A12 12 0 0 0 26 24.8a12 12 0 0 0 4.2-8.8A12 12 0 0 0 26 7.2z"
        />
      </svg>
    );
  }

  if (key === "amex" || key === "american_express") {
    const w = Math.round(height * (60 / 20));
    return (
      <svg {...common} width={w} height={height} viewBox="0 0 60 20">
        <rect width="60" height="20" rx="2.5" fill="#2E77BC" />
        <path
          fill="#fff"
          d="M8.2 5.2h3.1l.7 1.7.7-1.7h3.1v9.6h-2.1V8.1l-1.2 2.9h-1.6L9.7 8.1v6.7H7.6V5.2h.6zm12.6 0h6.4v1.8h-4.3v1.8h4v1.7h-4v2.4h4.4v1.9h-6.5V5.2zm9.1 0h2.4l1.6 5.2 1.6-5.2h2.4l-2.9 9.6h-2.2L28.2 5.2zm11.2 0h5.9v1.8h-1.9v7.8h-2.1V7h-1.9V5.2z"
        />
      </svg>
    );
  }

  if (key === "discover") {
    const w = Math.round(height * (70 / 20));
    return (
      <svg {...common} width={w} height={height} viewBox="0 0 70 20">
        <circle cx="58" cy="10" r="8" fill="#F47216" />
        <path
          fill="currentColor"
          d="M4 5.2h3.2c2.9 0 4.7 1.7 4.7 4.4S10.1 14 7.2 14H4V5.2zm2.1 1.8v5.2h1.1c1.6 0 2.5-.9 2.5-2.6S8.8 7 7.2 7H6.1zm8.6-1.8h2.1v7h3.4v1.8h-5.5V5.2zm8.2 0h2.1v8.8h-2.1V5.2zm4.6 0h2.3l2.8 5.4V5.2h2v8.8h-2.1l-3-5.6v5.6h-2V5.2zm10.4 0h5.6v1.8h-3.5v1.7h3.2v1.7h-3.2v1.8h3.6V14h-5.7V5.2z"
        />
      </svg>
    );
  }

  if (key === "unionpay") {
    const w = Math.round(height * (48 / 30));
    return (
      <svg {...common} width={w} height={height} viewBox="0 0 48 30">
        <rect x="1" y="3" width="14" height="24" rx="2" fill="#E21836" />
        <rect x="17" y="3" width="14" height="24" rx="2" fill="#00447C" />
        <rect x="33" y="3" width="14" height="24" rx="2" fill="#007B84" />
      </svg>
    );
  }

  const w = Math.round(height * 1.4);
  return (
    <svg {...common} width={w} height={height} viewBox="0 0 28 20">
      <rect
        x="1"
        y="2"
        width="26"
        height="16"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity="0.85"
      />
      <rect x="4" y="7" width="8" height="2.2" rx="1" fill="currentColor" opacity="0.85" />
      <rect x="4" y="11" width="12" height="2.2" rx="1" fill="currentColor" opacity="0.55" />
    </svg>
  );
}
