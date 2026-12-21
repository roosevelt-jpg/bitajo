"use client";

import { CoinBadge } from "@/components/ui/CoinBadge";
import { fmtFiat } from "@/lib/marketing-rates";
import { ratesAreLive } from "@/lib/marketing-rates";
import {
  assetBuyFiat,
  displayConfig,
  enabledCorridorCodes,
  useMarketingRates,
} from "@/lib/use-marketing-rates";

export function LiveRateTicker({
  assets,
  quoteCurrencies,
}: {
  assets?: string[];
  quoteCurrencies?: string[];
}) {
  const rates = useMarketingRates();
  const display = displayConfig(rates);
  if (!ratesAreLive(rates)) {
    return (
      <div
        className="ticker"
        aria-label="Live corridor rates"
        data-rates-source="unavailable"
        title={rates.message ?? "Live rates unavailable"}
      >
        <div className="track">
          <span className="tick-item">
            <b>Live rates unavailable</b>
            <span className="num">Waiting for live rates</span>
          </span>
        </div>
      </div>
    );
  }
  const fiats = (
    quoteCurrencies?.length ? quoteCurrencies : enabledCorridorCodes(rates)
  ).filter((c) => /^[A-Za-z]{2,8}$/.test(c));
  const safe = (assets?.length ? assets : display.tickerAssets).filter((c) =>
    /^[A-Za-z0-9]{1,16}$/.test(c),
  );
  const pairs = safe.flatMap((asset) => fiats.map((fiat) => ({ asset, fiat })));
  const ticks = [0, 1].flatMap((dup) =>
    pairs.map(({ asset, fiat }) => (
      <span key={`${dup}-${asset}-${fiat}`} className="tick-item">
        <CoinBadge symbol={asset} />
        <b>
          {asset}/{fiat}
        </b>
        <span className="num rate-flash">
          {fmtFiat(fiat, assetBuyFiat(rates, asset, fiat), display, rates.corridors)}
        </span>
      </span>
    )),
  );

  return (
    <div
      className="ticker"
      aria-label="Live corridor rates"
      data-rates-source={ratesAreLive(rates) ? "live" : "unavailable"}
      title={`Updated ${new Date(rates.updatedAt).toLocaleTimeString()}`}
    >
      <div className="track">{ticks}</div>
    </div>
  );
}
