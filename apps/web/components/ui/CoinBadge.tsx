/** Colored circular asset badge used on marketing ticker / rates / highlights. */

const GLYPHS: Record<string, string> = {
  BTC: "₿",
  ETH: "Ξ",
  USDT: "T",
  USDC: "$",
  SOL: "S",
  BNB: "B",
  TRX: "T",
  USD: "$",
};

export function coinGlyph(symbol: string) {
  return GLYPHS[symbol] ?? symbol[0] ?? "?";
}

export function coinClass(symbol: string, size: "sm" | "md" = "sm") {
  const sm = size === "sm" ? " sm" : "";
  return `coin${sm} c-${symbol.toLowerCase()}`;
}

export function CoinBadge({
  symbol,
  size = "sm",
  className,
  title,
}: {
  symbol: string;
  size?: "sm" | "md";
  className?: string;
  title?: string;
}) {
  return (
    <span
      className={`${coinClass(symbol, size)}${className ? ` ${className}` : ""}`}
      title={title ?? symbol}
      aria-hidden={title ? undefined : true}
    >
      <span className="coin-glyph">{coinGlyph(symbol)}</span>
    </span>
  );
}
