/** Display catalog for known assets — balances/rates come from live APIs. */
export type AssetMeta = {
  symbol: string;
  name: string;
  mark: string;
  color: string;
};

export const ASSET_CATALOG: AssetMeta[] = [
  { symbol: "BTC", name: "Bitcoin", mark: "₿", color: "#f7931a" },
  { symbol: "ETH", name: "Ethereum", mark: "Ξ", color: "#627eea" },
  { symbol: "USDT", name: "Tether", mark: "T", color: "#26a17b" },
  { symbol: "SOL", name: "Solana", mark: "S", color: "#9945ff" },
  { symbol: "BNB", name: "BNB", mark: "B", color: "#f3ba2f" },
  { symbol: "TRX", name: "TRON", mark: "T", color: "#ef0027" },
  { symbol: "USDC", name: "USD Coin", mark: "$", color: "#2775ca" },
  { symbol: "USD", name: "US Dollar", mark: "$", color: "#2433ff" },
  { symbol: "NGN", name: "Naira", mark: "₦", color: "#008751" },
  { symbol: "GHS", name: "Cedi", mark: "₵", color: "#ce1126" },
];

/** @deprecated Use ASSET_CATALOG + live balances. Kept alias for gradual migration. */
export type MarketAsset = AssetMeta & {
  priceUsd: number;
  changePct: number;
  balance: number;
  balanceUsd: number;
  marketCap: string;
  volume24h: string;
  range24h: string;
  spark: number[];
};

export const MARKET_ASSETS: MarketAsset[] = ASSET_CATALOG.map((a) => ({
  ...a,
  priceUsd: 0,
  changePct: 0,
  balance: 0,
  balanceUsd: 0,
  marketCap: "—",
  volume24h: "—",
  range24h: "—",
  spark: [],
}));

export function getAsset(symbol: string): MarketAsset {
  const hit = MARKET_ASSETS.find((a) => a.symbol.toUpperCase() === symbol.toUpperCase());
  return (
    hit ?? {
      symbol: symbol.toUpperCase(),
      name: symbol.toUpperCase(),
      mark: symbol.slice(0, 1).toUpperCase(),
      priceUsd: 0,
      changePct: 0,
      balance: 0,
      balanceUsd: 0,
      marketCap: "—",
      volume24h: "—",
      range24h: "—",
      spark: [],
      color: "#2433ff",
    }
  );
}

export function getAssetMeta(symbol: string): AssetMeta {
  const hit = ASSET_CATALOG.find((a) => a.symbol.toUpperCase() === symbol.toUpperCase());
  return (
    hit ?? {
      symbol: symbol.toUpperCase(),
      name: symbol.toUpperCase(),
      mark: symbol.slice(0, 1).toUpperCase(),
      color: "#2433ff",
    }
  );
}
