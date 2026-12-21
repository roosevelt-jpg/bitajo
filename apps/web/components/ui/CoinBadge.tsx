/** Realistic asset marks used on marketing ticker / rates / highlights. */

const COIN_SRC: Record<string, string> = {
  BTC: "/brand/coins/btc.svg",
  ETH: "/brand/coins/eth.svg",
  USDT: "/brand/coins/usdt.svg",
  USDC: "/brand/coins/usdc.svg",
  SOL: "/brand/coins/sol.svg",
  BNB: "/brand/coins/bnb.svg",
  TRX: "/brand/coins/trx.svg",
};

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
  const src = COIN_SRC[symbol.toUpperCase()];
  const px = size === "md" ? 22 : 18;
  return (
    <span
      className={`${coinClass(symbol, size)}${src ? " has-logo" : ""}${className ? ` ${className}` : ""}`}
      title={title ?? symbol}
      aria-hidden={title ? undefined : true}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={px} height={px} className="coin-logo" />
      ) : (
        <span className="coin-glyph">{coinGlyph(symbol)}</span>
      )}
    </span>
  );
}
