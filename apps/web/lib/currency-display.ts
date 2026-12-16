/** Currency symbols and fiat/crypto display helpers for the signed-in app. */

const SYMBOLS: Record<string, string> = {
  GHS: "₵",
  NGN: "₦",
  USD: "$",
  EUR: "€",
  GBP: "£",
  USDT: "₮",
  USDC: "$",
  BTC: "₿",
  ETH: "Ξ",
};

const FIAT = new Set(["GHS", "NGN", "USD", "EUR", "GBP", "CAD", "AED", "KES", "ZAR"]);

export function currencySymbol(code: string): string {
  return SYMBOLS[code.toUpperCase()] ?? code;
}

export function isFiatAsset(code: string): boolean {
  return FIAT.has(code.toUpperCase());
}

export function formatMoneyLabel(amount: string | number, code: string): string {
  const symbol = currencySymbol(code);
  const value =
    typeof amount === "number"
      ? amount.toLocaleString(undefined, { maximumFractionDigits: 8 })
      : amount;
  if (symbol.length === 1 && !/[A-Z]/.test(symbol)) return `${symbol}${value}`;
  return `${value} ${symbol}`;
}

export function assetTitle(code: string): string {
  const upper = code.toUpperCase();
  if (upper === "GHS") return "Ghana cedi";
  if (upper === "NGN") return "Nigerian naira";
  if (upper === "USD") return "US dollar";
  if (upper === "BTC") return "Bitcoin";
  if (upper === "ETH") return "Ethereum";
  if (upper === "USDT") return "Tether";
  if (upper === "USDC") return "USD Coin";
  return upper;
}
