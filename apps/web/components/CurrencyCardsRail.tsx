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
      {wallets.map((wallet) => (
        <article key={wallet.assetCode} className="currencycard">
          <div className="currencycard-top">
            <AssetMark code={wallet.assetCode} size={20} />
            <div className="grow">
              <div className="currencycard-code">{wallet.assetCode}</div>
            </div>
          </div>
          <div className="currencycard-bal">
            <b>
              {hidden
                ? "••••••"
                : `${currencySymbol(wallet.assetCode)}${format(wallet.available)}`}
            </b>
          </div>
          <div className="currencycard-actions">
            <Link href="/deposit">Add</Link>
            <Link href="/convert">Swap</Link>
            <Link href="/send">Send</Link>
          </div>
        </article>
      ))}
    </div>
  );
}
