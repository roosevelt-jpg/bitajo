"use client";

import Link from "next/link";
import { AssetMark } from "@/components/ui/AssetMark";
import { currencySymbol } from "@/lib/currency-display";

export type CurrencyCardStat = {
  assetCode: string;
  available: number;
  isHomeFiat?: boolean;
  isForeignFiat?: boolean;
  inMinor: number;
  outMinor: number;
};

const THEMES = ["cobalt", "aurora", "metal", "lime", "pearl"] as const;

function themeFor(code: string, index: number) {
  const map: Record<string, (typeof THEMES)[number]> = {
    GHS: "lime",
    NGN: "aurora",
    USD: "pearl",
    USDT: "metal",
    USDC: "metal",
    BTC: "cobalt",
    ETH: "cobalt",
  };
  return map[code] ?? THEMES[index % THEMES.length];
}

export function CurrencyCardsRail({
  wallets,
  hidden,
  format,
}: {
  wallets: CurrencyCardStat[];
  hidden: boolean;
  format: (amount: number, max?: number) => string;
}) {
  if (!wallets.length) return null;

  return (
    <div className="currencyrail" aria-label="Balances by currency">
      {wallets.map((wallet, index) => {
        const inAmt = wallet.inMinor;
        const outAmt = wallet.outMinor;
        const total = inAmt + outAmt;
        const inPct = total > 0 ? Math.round((inAmt / total) * 100) : 50;
        const net = inAmt - outAmt;
        const netPositive = net >= 0;
        const scale =
          wallet.assetCode === "BTC" || wallet.assetCode === "ETH"
            ? 1e8
            : wallet.assetCode === "USDT" || wallet.assetCode === "USDC"
              ? 1e6
              : 100;
        const inDisplay = inAmt / scale;
        const outDisplay = outAmt / scale;

        return (
          <article
            key={wallet.assetCode}
            className="currencycard"
            data-theme={themeFor(wallet.assetCode, index)}
          >
            <div className="currencycard-top">
              <AssetMark code={wallet.assetCode} size={36} />
              <div className="grow">
                <div className="currencycard-code">{wallet.assetCode}</div>
                <div className="currencycard-sub">
                  {wallet.isHomeFiat
                    ? "Home"
                    : wallet.isForeignFiat
                      ? "Cross-hold"
                      : "Wallet"}
                </div>
              </div>
              <span className={`currencycard-net ${netPositive ? "up" : "down"}`}>
                {hidden ? "··" : netPositive ? "↑ in" : "↓ out"}
              </span>
            </div>

            <div className="currencycard-bal">
              <small>Available</small>
              <b>
                {hidden
                  ? "••••••"
                  : `${currencySymbol(wallet.assetCode)}${format(wallet.available)}`}
              </b>
            </div>

            <div className="currencycard-flow" aria-hidden={hidden}>
              <div className="currencycard-bar">
                <i style={{ width: `${inPct}%` }} />
              </div>
              <div className="currencycard-stats">
                <span className="up">
                  +{hidden ? "··" : format(inDisplay, 4)}
                </span>
                <span className="down">
                  −{hidden ? "··" : format(outDisplay, 4)}
                </span>
              </div>
            </div>

            <div className="currencycard-actions">
              <Link href="/deposit">Add</Link>
              <Link href="/convert">Swap</Link>
              <Link href="/send">Send</Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
