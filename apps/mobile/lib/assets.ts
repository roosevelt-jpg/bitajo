export type MarketAsset = {
  symbol: string;
  name: string;
  mark: string;
  priceUsd: number;
  changePct: number;
  balance: number;
  balanceUsd: number;
  marketCap: string;
  volume24h: string;
  range24h: string;
  spark: number[];
  color: string;
};

export const MARKET_ASSETS: MarketAsset[] = [
  {
    symbol: "BTC",
    name: "Bitcoin",
    mark: "₿",
    priceUsd: 96420,
    changePct: 2.4,
    balance: 0.0182,
    balanceUsd: 1754.84,
    marketCap: "$1.91T",
    volume24h: "$38.2B",
    range24h: "$94,110 – $96,880",
    spark: [91200, 92100, 91700, 93400, 94100, 93500, 94800, 95200, 94600, 95900, 96100, 95700, 96420],
    color: "#f7931a",
  },
  {
    symbol: "ETH",
    name: "Ethereum",
    mark: "Ξ",
    priceUsd: 3420,
    changePct: -0.8,
    balance: 0.0291,
    balanceUsd: 99.46,
    marketCap: "$411B",
    volume24h: "$18.4B",
    range24h: "$3,380 – $3,490",
    spark: [3480, 3460, 3440, 3455, 3430, 3410, 3425, 3400, 3415, 3435, 3420],
    color: "#627eea",
  },
  {
    symbol: "USDT",
    name: "Tether",
    mark: "T",
    priceUsd: 1,
    changePct: 0,
    balance: 2140,
    balanceUsd: 2140,
    marketCap: "$120B",
    volume24h: "$62B",
    range24h: "$0.999 – $1.001",
    spark: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    color: "#26a17b",
  },
  {
    symbol: "SOL",
    name: "Solana",
    mark: "S",
    priceUsd: 212,
    changePct: 5.1,
    balance: 0,
    balanceUsd: 0,
    marketCap: "$98B",
    volume24h: "$4.1B",
    range24h: "$198 – $214",
    spark: [190, 195, 193, 200, 205, 202, 208, 210, 207, 211, 212],
    color: "#9945ff",
  },
  {
    symbol: "USDC",
    name: "USD Coin",
    mark: "$",
    priceUsd: 1,
    changePct: 0,
    balance: 0,
    balanceUsd: 0,
    marketCap: "$38B",
    volume24h: "$8B",
    range24h: "$0.999 – $1.001",
    spark: [1, 1, 1, 1, 1, 1, 1],
    color: "#2775ca",
  },
];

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
      spark: [1, 2, 1.5, 2.2, 1.8, 2.4],
      color: "#2433ff",
    }
  );
}
