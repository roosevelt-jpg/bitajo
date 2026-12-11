import type { ReactNode } from "react";
import { View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

export type CardNetwork =
  | "visa"
  | "mastercard"
  | "amex"
  | "discover"
  | "unionpay"
  | "unknown";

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

function Wrap({
  label,
  width,
  height,
  children,
}: {
  label: string;
  width: number;
  height: number;
  children: ReactNode;
}) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{ width, height }}
    >
      {children}
    </View>
  );
}

export function CardNetworkLogo({
  network,
  height = 22,
  color = "#ffffff",
}: {
  network?: string | null;
  height?: number;
  color?: string;
}) {
  const key = normalizeCardNetwork(network);

  if (key === "visa") {
    const w = Math.round(height * (60 / 20));
    return (
      <Wrap label="Visa" width={w} height={height}>
        <Svg width={w} height={height} viewBox="0 0 60 20">
          <Path
            fill={color}
            d="M25.6 18.4h-3.7L24.2 1.6h3.7l-2.3 16.8zm16.3-16.4c-.7-.3-1.9-.6-3.3-.6-3.7 0-6.2 1.9-6.3 4.7-.1 2 1.9 3.2 3.4 3.8 1.5.7 2 .1 2 1.6 0 .9-.9 1.3-2.2 1.3-1.5 0-2.2-.2-3.5-.7l-.5-.2-.5 3c.9.4 2.5.7 4.1.7 3.8 0 6.3-1.9 6.4-4.9.1-1.6-1-2.9-3.3-3.9-1.4-.7-2.2-1.1-2.2-1.8 0-.6.7-1.2 2.2-1.2 1.2 0 2.1.2 2.8.5l.3.1.5-2.9zm10.3 16.4h-3.2c-.5 0-.9-.2-1.1-.7l-6.1-14.5h4l.5 1.3c.7-.3 1.8-.6 2.8-.6 3.1 0 5.1 2.1 5.1 5.4 0 3.6-2.2 5.7-5.7 5.7-.8 0-1.6-.2-2.1-.4l1.4 3.8h.1zm-2.7-11.6c-.7 0-1.4.2-1.8.4l1 3.7c.3.1.8.2 1.3.2 1.8 0 3-1.2 3-2.9-.1-1.4-1-1.4-2.5-1.4zM16.1 1.6l-3.8 10.5-.4-2c-.7-2.3-2.9-4.8-5.4-6l3.5 12.3h4l5.9-14.8h-3.8zM5.3 1.6H.1L0 1.9c4.1 1 6.8 3.5 7.9 6.4L6.5 2.3c-.2-.6-.6-.8-1.2-.7z"
          />
        </Svg>
      </Wrap>
    );
  }

  if (key === "mastercard") {
    const w = Math.round(height * (52 / 32));
    return (
      <Wrap label="Mastercard" width={w} height={height}>
        <Svg width={w} height={height} viewBox="0 0 52 32">
          <Circle cx="20" cy="16" r="12" fill="#EB001B" />
          <Circle cx="32" cy="16" r="12" fill="#F79E1B" />
          <Path
            fill="#FF5F00"
            d="M26 7.2a12 12 0 0 0-4.2 8.8A12 12 0 0 0 26 24.8a12 12 0 0 0 4.2-8.8A12 12 0 0 0 26 7.2z"
          />
        </Svg>
      </Wrap>
    );
  }

  if (key === "amex") {
    const w = Math.round(height * (60 / 20));
    return (
      <Wrap label="American Express" width={w} height={height}>
        <Svg width={w} height={height} viewBox="0 0 60 20">
          <Rect width="60" height="20" rx="2.5" fill="#2E77BC" />
          <Path
            fill="#fff"
            d="M8.2 5.2h3.1l.7 1.7.7-1.7h3.1v9.6h-2.1V8.1l-1.2 2.9h-1.6L9.7 8.1v6.7H7.6V5.2h.6zm12.6 0h6.4v1.8h-4.3v1.8h4v1.7h-4v2.4h4.4v1.9h-6.5V5.2zm9.1 0h2.4l1.6 5.2 1.6-5.2h2.4l-2.9 9.6h-2.2L28.2 5.2zm11.2 0h5.9v1.8h-1.9v7.8h-2.1V7h-1.9V5.2z"
          />
        </Svg>
      </Wrap>
    );
  }

  if (key === "discover") {
    const w = Math.round(height * (70 / 20));
    return (
      <Wrap label="Discover" width={w} height={height}>
        <Svg width={w} height={height} viewBox="0 0 70 20">
          <Circle cx="58" cy="10" r="8" fill="#F47216" />
          <Path
            fill={color}
            d="M4 5.2h3.2c2.9 0 4.7 1.7 4.7 4.4S10.1 14 7.2 14H4V5.2zm2.1 1.8v5.2h1.1c1.6 0 2.5-.9 2.5-2.6S8.8 7 7.2 7H6.1zm8.6-1.8h2.1v7h3.4v1.8h-5.5V5.2zm8.2 0h2.1v8.8h-2.1V5.2zm4.6 0h2.3l2.8 5.4V5.2h2v8.8h-2.1l-3-5.6v5.6h-2V5.2zm10.4 0h5.6v1.8h-3.5v1.7h3.2v1.7h-3.2v1.8h3.6V14h-5.7V5.2z"
          />
        </Svg>
      </Wrap>
    );
  }

  if (key === "unionpay") {
    const w = Math.round(height * (48 / 30));
    return (
      <Wrap label="UnionPay" width={w} height={height}>
        <Svg width={w} height={height} viewBox="0 0 48 30">
          <Rect x="1" y="3" width="14" height="24" rx="2" fill="#E21836" />
          <Rect x="17" y="3" width="14" height="24" rx="2" fill="#00447C" />
          <Rect x="33" y="3" width="14" height="24" rx="2" fill="#007B84" />
        </Svg>
      </Wrap>
    );
  }

  const w = Math.round(height * 1.4);
  return (
    <Wrap label="Card network" width={w} height={height}>
      <Svg width={w} height={height} viewBox="0 0 28 20">
        <Rect
          x="1"
          y="2"
          width="26"
          height="16"
          rx="3"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          opacity="0.85"
        />
        <Rect x="4" y="7" width="8" height="2.2" rx="1" fill={color} opacity="0.85" />
        <Rect x="4" y="11" width="12" height="2.2" rx="1" fill={color} opacity="0.55" />
      </Svg>
    </Wrap>
  );
}
