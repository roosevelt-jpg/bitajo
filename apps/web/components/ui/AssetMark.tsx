"use client";

import { CoinBadge } from "@/components/ui/CoinBadge";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { currencySymbol, isFiatAsset } from "@/lib/currency-display";

/** Wallet/asset mark: fiat shows a flag + symbol, crypto shows the coin badge. */
export function AssetMark({
  code,
  size = 32,
}: {
  code: string;
  size?: number;
}) {
  const upper = code.toUpperCase();
  if (isFiatAsset(upper)) {
    return (
      <span
        className="avatar"
        style={{
          width: size,
          height: size,
          background: "var(--surface)",
          border: "1px solid var(--line)",
          gap: 0,
          overflow: "hidden",
          position: "relative",
        }}
        title={upper}
      >
        <CountryFlag currency={upper} title={upper} />
        <span
          style={{
            position: "absolute",
            right: 1,
            bottom: 0,
            font: `700 ${Math.max(9, size * 0.34)}px/1 var(--display)`,
            color: "var(--ink)",
            textShadow: "0 0 2px #fff",
          }}
        >
          {currencySymbol(upper)}
        </span>
      </span>
    );
  }
  return (
    <span className="avatar" style={{ width: size, height: size, background: "transparent", padding: 0 }}>
      <CoinBadge symbol={upper} size={size >= 36 ? "md" : "sm"} title={upper} />
    </span>
  );
}

export function CurrencyPairMark({
  from,
  to,
}: {
  from: string;
  to: string;
}) {
  return (
    <span className="row" style={{ gap: 6, alignItems: "center" }}>
      <AssetMark code={from} size={28} />
      <span aria-hidden style={{ opacity: 0.55 }}>
        →
      </span>
      <AssetMark code={to} size={28} />
      <span className="small" style={{ fontWeight: 700 }}>
        {currencySymbol(from)}/{currencySymbol(to)}
      </span>
    </span>
  );
}
