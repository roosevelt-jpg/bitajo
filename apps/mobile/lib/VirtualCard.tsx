import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, radius, spacing } from "./theme";

export function VirtualCard({
  last4,
  status,
  balanceLabel,
  holder = "CARD HOLDER",
  frozen,
  pan,
  expiry = "09/29",
  cvv,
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
}) {
  return (
    <View style={[styles.card, frozen && styles.frozen]}>
      <View style={styles.row}>
        <Text style={styles.brand}>bitajo</Text>
        <Text style={styles.bal}>{balanceLabel ?? status ?? "Virtual"}</Text>
      </View>
      <View style={styles.chip} />
      <Text style={styles.pan}>{pan ?? `5399 ···· ···· ${last4}`}</Text>
      <View style={styles.row}>
        <Text style={styles.meta}>
          {holder} · {expiry}
        </Text>
        <Text style={styles.meta}>{cvv ? `CVV ${cvv}` : "VISA"}</Text>
      </View>
      {frozen ? <Text style={styles.freezeTag}>Frozen</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.brand,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 14,
    minHeight: 180,
    justifyContent: "space-between",
  },
  frozen: { opacity: 0.72 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: {
    color: colors.onBrand,
    fontWeight: "800",
    fontSize: 18,
    fontFamily: fonts.displayExtra,
  },
  bal: { color: colors.lime, fontWeight: "700", fontFamily: fonts.textSemi },
  chip: {
    width: 36,
    height: 28,
    borderRadius: 6,
    backgroundColor: "rgba(214,255,60,0.85)",
  },
  pan: {
    color: colors.onBrand,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: 1,
    fontVariant: ["tabular-nums"],
    fontFamily: fonts.displaySemi,
  },
  meta: { color: "rgba(255,255,255,0.8)", fontSize: 12, fontFamily: fonts.text },
  freezeTag: {
    position: "absolute",
    right: 16,
    top: 72,
    color: colors.warn,
    fontWeight: "700",
    fontFamily: fonts.textBold,
  },
});
