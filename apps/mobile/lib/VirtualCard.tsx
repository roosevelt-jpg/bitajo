import { StyleSheet, Text, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";
import { CardNetworkLogo, normalizeCardNetwork } from "./CardNetworkLogo";
import { t } from "./content";
import { colors, fonts, radius, spacing } from "./theme";

function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Rect width="40" height="40" rx="11" fill="#2433ff" />
      <Path
        d="M12 9h9.5a6 6 0 0 1 3.7 10.7A6.6 6.6 0 0 1 22 31H12z"
        fill="#fff"
      />
      <Circle cx="19.5" cy="15.3" r="2.6" fill="#2433ff" />
      <Path d="M17 21h4.2a2.5 2.5 0 0 1 0 5H17z" fill="#d6ff3c" />
    </Svg>
  );
}

function Chip() {
  return (
    <Svg width={42} height={32} viewBox="0 0 40 30">
      <Defs>
        <LinearGradient id="mChip" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#f3e0a0" />
          <Stop offset="45%" stopColor="#d4af37" />
          <Stop offset="100%" stopColor="#8a6b1f" />
        </LinearGradient>
      </Defs>
      <Rect x="0.5" y="0.5" width="39" height="29" rx="5" fill="url(#mChip)" stroke="#c9a227" strokeWidth="0.8" />
      <Path d="M0 10h40M0 20h40M14 0v30M26 0v30" stroke="#b8922a" strokeWidth="0.7" opacity="0.7" />
    </Svg>
  );
}

function Contactless({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path
        d="M8 8c2.2 2.2 2.2 5.8 0 8M11 5.5c3.6 3.6 3.6 9.4 0 13M14 3c5 5 5 13 0 18"
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function VirtualCard({
  last4,
  status,
  balanceLabel,
  holder,
  frozen,
  pan,
  expiry = "09/29",
  cvv,
  network = "visa",
  metal = false,
  theme,
}: {
  last4: string;
  status?: string;
  balanceLabel?: string;
  holder?: string;
  frozen?: boolean;
  /** Full PAN when revealed after Face ID. */
  pan?: string;
  expiry?: string;
  cvv?: string;
  /** Card scheme shown as a logo (never plain brand text). */
  network?: string;
  /** Brushed metal face when true. */
  metal?: boolean;
  theme?: "cobalt" | "metal" | "lime" | "aurora" | "pearl";
}) {
  const holderLabel = holder ?? t("mobile.cards.holder");
  const scheme = normalizeCardNetwork(network);
  const finish = theme ?? (metal ? "metal" : "cobalt");
  const light = finish === "metal" || finish === "lime" || finish === "pearl";
  const ink = light ? "#12141c" : colors.onBrand;
  const logoColor = scheme === "mastercard" ? undefined : ink;
  const face =
    finish === "metal"
      ? styles.metal
      : finish === "lime"
        ? styles.lime
        : finish === "pearl"
          ? styles.pearl
          : finish === "aurora"
            ? styles.aurora
            : null;

  return (
    <View style={[styles.card, face, frozen && styles.frozen]}>
      <View pointerEvents="none" style={styles.watermarkWrap}>
        {Array.from({ length: 16 }).map((_, i) => (
          <View key={i} style={styles.watermarkMark}>
            <LogoMark size={22} />
          </View>
        ))}
      </View>
      {metal ? <View pointerEvents="none" style={styles.sheen} /> : null}
      <View style={styles.row}>
        <View style={styles.brandRow}>
          <LogoMark size={26} />
          <Text style={[styles.brand, { color: ink }]}>{t("mobile.brand")}</Text>
        </View>
        <Text style={[styles.bal, light && { color: "#3d4a12" }]}>
          {balanceLabel ?? status ?? t("mobile.cards.virtual")}
        </Text>
      </View>
      <View style={styles.chipRow}>
        <Chip />
        <Contactless color={light ? "rgba(18,20,28,0.7)" : "rgba(255,255,255,0.75)"} />
        <View style={{ flex: 1 }} />
        {!cvv ? (
          <CardNetworkLogo
            network={scheme}
            height={scheme === "mastercard" ? 26 : 20}
            color={logoColor ?? ink}
          />
        ) : null}
      </View>
      <Text style={[styles.pan, { color: ink }]}>
        {pan ?? t("mobile.cards.panMask", { last4 })}
      </Text>
      <View style={styles.row}>
        <Text style={[styles.meta, { color: light ? "rgba(18,20,28,0.72)" : "rgba(255,255,255,0.78)" }]}>
          {t("mobile.cards.holderExpiry", { holder: holderLabel, expiry })}
        </Text>
        {cvv ? (
          <Text style={[styles.meta, { color: ink }]}>{t("mobile.cards.cvv", { cvv })}</Text>
        ) : null}
      </View>
      {frozen ? <Text style={styles.freezeTag}>{t("mobile.cards.frozen")}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.brand,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 14,
    minHeight: 188,
    justifyContent: "space-between",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  metal: {
    backgroundColor: "#dfe3ea",
    borderColor: "rgba(255,255,255,0.55)",
  },
  lime: { backgroundColor: "#d6ff3c", borderColor: "rgba(11,13,23,0.08)" },
  pearl: { backgroundColor: "#eef0f8", borderColor: "rgba(11,13,23,0.08)" },
  aurora: { backgroundColor: "#1a24d6", borderColor: "rgba(214,255,60,0.35)" },
  frozen: { opacity: 0.72 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  brand: {
    color: colors.onBrand,
    fontFamily: fonts.displayExtra,
    fontWeight: "800",
    fontSize: 18,
    letterSpacing: -0.4,
    textTransform: "lowercase",
  },
  bal: { color: colors.lime, fontFamily: fonts.textSemi, fontWeight: "600", fontSize: 13 },
  chipRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 2 },
  pan: {
    color: colors.onBrand,
    fontFamily: fonts.textBold,
    fontWeight: "700",
    fontSize: 20,
    letterSpacing: 1.5,
  },
  meta: { color: "rgba(255,255,255,0.78)", fontFamily: fonts.text, fontSize: 12 },
  freezeTag: {
    position: "absolute",
    right: spacing.lg,
    top: spacing.lg + 28,
    color: colors.warn,
    fontFamily: fonts.textBold,
    fontWeight: "700",
  },
  watermarkWrap: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 18,
    opacity: 0.1,
    transform: [{ rotate: "-18deg" }, { scale: 1.15 }],
    padding: 8,
  },
  watermarkMark: { marginRight: 16, marginBottom: 22 },
  sheen: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.22)",
    opacity: 0.35,
  },
});
