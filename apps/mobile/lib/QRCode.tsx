import { View } from "react-native";
import Svg, { Rect } from "react-native-svg";
import { colors } from "./theme";

/** Lightweight QR stand-in from address bytes (no native QR dep). */
export function QRCode({
  value,
  size = 200,
}: {
  value: string;
  size?: number;
}) {
  const n = 21;
  const cells = encode(value, n);
  const cell = size / n;

  return (
    <View style={{ width: size, height: size, backgroundColor: colors.bg }}>
      <Svg width={size} height={size}>
        {cells.map((on, i) => {
          if (!on) return null;
          const row = Math.floor(i / n);
          const col = i % n;
          return (
            <Rect
              key={i}
              x={col * cell}
              y={row * cell}
              width={cell}
              height={cell}
              fill={colors.ink}
            />
          );
        })}
      </Svg>
    </View>
  );
}

function encode(value: string, n: number): boolean[] {
  const out = Array.from({ length: n * n }, () => false);
  // Finder patterns
  stampFinder(out, n, 0, 0);
  stampFinder(out, n, n - 7, 0);
  stampFinder(out, n, 0, n - 7);

  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 33 + value.charCodeAt(i)) >>> 0;
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      if (inFinder(n, row, col)) continue;
      const bit = (h ^ (row * 131 + col * 17 + value.length * 7)) & 1;
      out[row * n + col] = bit === 0;
      h = (h * 1664525 + 1013904223) >>> 0;
    }
  }
  return out;
}

function inFinder(n: number, row: number, col: number) {
  return (
    (row < 8 && col < 8) ||
    (row < 8 && col >= n - 8) ||
    (row >= n - 8 && col < 8)
  );
}

function stampFinder(out: boolean[], n: number, ox: number, oy: number) {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const edge = r === 0 || r === 6 || c === 0 || c === 6;
      const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      out[(oy + r) * n + (ox + c)] = edge || core;
    }
  }
}
