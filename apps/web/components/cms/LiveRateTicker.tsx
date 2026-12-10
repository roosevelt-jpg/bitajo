"use client";

import { fmtFiat } from "@/lib/marketing-rates";
import {
  assetBuyFiat,
  useMarketingRates,
} from "@/lib/use-marketing-rates";

function coinClass(symbol: string) {
  return `coin sm c-${symbol.toLowerCase()}`;
}

function coinGlyph(symbol: string) {
  const map: Record<string, string> = {
    BTC: "₿",
    ETH: "Ξ",
    USDT: "T",
    USDC: "$",
    SOL: "S",
    BNB: "B",
    TRX: "T",
    USD: "$",
  };
  return map[symbol] ?? symbol[0];
}

const FIATS = ["GHS", "NGN"] as const;

export function LiveRateTicker({ assets }: { assets: string[] }) {
  const rates = useMarketingRates();
  const safe = assets.filter((c) => /^[A-Za-z0-9]{1,16}$/.test(c));
  const pairs = safe.flatMap((c) => FIATS.map((fiat) => ({ asset: c, fiat })));
  const ticks = [0, 1].flatMap((dup) =>
    pairs.map(({ asset, fiat }) => (
      <span key={`${dup}-${asset}-${fiat}`} className="tick-item">
        <span className={coinClass(asset)}>{coinGlyph(asset)}</span>
        <b>
          {asset}/{fiat}
        </b>
        <span className="num rate-flash">
          {fmtFiat(fiat, assetBuyFiat(rates, asset, fiat) || 1)}
        </span>
      </span>
    )),
  );

  return (
    <div
      className="ticker"
      aria-label="Live Cedis and Naira rates"
      data-rates-source={rates.source}
      title={`Updated ${new Date(rates.updatedAt).toLocaleTimeString()}`}
    >
      <div className="track">{ticks}</div>
    </div>
  );
}
