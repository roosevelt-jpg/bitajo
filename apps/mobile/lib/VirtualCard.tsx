import { StyleSheet, Text, View } from "react-native";
import { CardNetworkLogo, normalizeCardNetwork } from "./CardNetworkLogo";
import { t } from "./content";
import { colors, fonts, radius, spacing } from "./theme";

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
}) {
  const holderLabel = holder ?? t("mobile.cards.holder");
  const scheme = normalizeCardNetwork(network);
  const logoColor = scheme === "mastercard" ? undefined : colors.onBrand;

  return (
    <View style={[styles.card, frozen && styles.frozen]}>
      <View pointerEvents="none" style={styles.watermarkWrap}>
        {Array.from({ length: 12 }).map((_, i) => (
          <Text key={i} style={styles.watermark}>
            bitajo
          </Text>
        ))}
      </View>
      <View style={styles.row}>
        <Text style={styles.brand}>{t("mobile.brand")}</Text>
        <Text style={styles.bal}>
          {balanceLabel ?? status ?? t("mobile.cards.virtual")}
        </Text>
      </View>
      <View style={styles.chip} />
      <Text style={styles.pan}>
        {pan ?? t("mobile.cards.panMask", { last4 })}
      </Text>
      <View style={styles.row}>
        <Text style={styles.meta}>
          {t("mobile.cards.holderExpiry", { holder: holderLabel, expiry })}
        </Text>
        {cvv ? (
          <Text style={styles.meta}>{t("mobile.cards.cvv", { cvv })}</Text>
        ) : (
          <CardNetworkLogo
            network={scheme}
            height={scheme === "mastercard" ? 26 : 20}
            color={logoColor ?? colors.onBrand}
          />
        )}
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
    minHeight: 180,
    justifyContent: "space-between",
  },
  frozen: { opacity: 0.72 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: {
    color: colors.onBrand,
    fontFamily: fonts.displayExtra,
    fontWeight: "800",
    fontSize: 18,
    letterSpacing: -0.4,
    textTransform: "lowercase",
  },
  bal: { color: colors.lime, fontFamily: fonts.textSemi, fontWeight: "600", fontSize: 13 },
  chip: {
    width: 42,
    height: 32,
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.22)",
  },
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
    transform: [{ rotate: "-18deg" }, { scale: 1.2 }],
    padding: 8,
  },
  watermark: {
    color: colors.onBrand,
    fontFamily: fonts.displayExtra,
    fontWeight: "800",
    fontSize: 18,
    letterSpacing: 1,
    marginRight: 20,
    marginBottom: 28,
  },
});
