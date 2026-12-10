"use client";

import { fmtFiat } from "@/lib/marketing-rates";
import {
  assetBuyFiat,
  displayConfig,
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

export function LiveRateTicker({
  assets,
  quoteCurrencies,
}: {
  assets?: string[];
  /** Optional CMS override; otherwise admin Pricing → Display corridors */
  quoteCurrencies?: string[];
}) {
  const rates = useMarketingRates();
  const display = displayConfig(rates);
  const fiats = (
    quoteCurrencies?.length ? quoteCurrencies : display.quoteCurrencies
  ).filter((c) => /^[A-Za-z]{2,8}$/.test(c));
  const safe = (assets?.length ? assets : display.tickerAssets).filter((c) =>
    /^[A-Za-z0-9]{1,16}$/.test(c),
  );
  const pairs = safe.flatMap((asset) => fiats.map((fiat) => ({ asset, fiat })));
  const ticks = [0, 1].flatMap((dup) =>
    pairs.map(({ asset, fiat }) => (
      <span key={`${dup}-${asset}-${fiat}`} className="tick-item">
        <span className={coinClass(asset)}>{coinGlyph(asset)}</span>
        <b>
          {asset}/{fiat}
        </b>
        <span className="num rate-flash">
          {fmtFiat(fiat, assetBuyFiat(rates, asset, fiat) || 1, display)}
        </span>
      </span>
    )),
  );

  return (
    <div
      className="ticker"
      aria-label="Live rates"
      data-rates-source={rates.source}
      title={`Updated ${new Date(rates.updatedAt).toLocaleTimeString()}`}
    >
      <div className="track">{ticks}</div>
    </div>
  );
}
