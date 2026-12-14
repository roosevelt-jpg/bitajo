import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { VirtualCard } from "@/lib/VirtualCard";
import { t, useOnboarding } from "@/lib/content";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function OnboardingScreen() {
  const slides = useOnboarding();
  const [i, setI] = useState(0);
  const slide = slides[i] ?? slides[0];

  function next() {
    if (i < slides.length - 1) setI(i + 1);
    else router.replace("/welcome");
  }

  if (!slide) {
    router.replace("/welcome");
    return null;
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <View />
        <Pressable onPress={() => router.replace("/welcome")} hitSlop={12}>
          <Text style={styles.skip}>{t("mobile.onboarding.skip")}</Text>
        </Pressable>
      </View>
      <View style={styles.body}>
        <View style={styles.visual}>
          {i === 0 ? <SellPreview /> : i === 1 ? <UsdPreview /> : <CardPreview />}
        </View>
        <View style={styles.copy}>
          <View style={styles.dots}>
            {slides.map((s, idx) => (
              <View key={s.id} style={[styles.dot, idx === i && styles.dotOn]} />
            ))}
          </View>
          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.bodyText}>{slide.body}</Text>
        </View>
      </View>
      <View style={styles.foot}>
        <Pressable style={styles.primary} onPress={next}>
          <Text style={styles.primaryText}>
            {i < slides.length - 1
              ? t("mobile.onboarding.continue")
              : t("mobile.onboarding.start")}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function SellPreview() {
  return (
    <View style={styles.sellCard}>
      <View style={styles.sellRow}>
        <View style={styles.coin}>
          <Text style={styles.coinText}>T</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sellAmt}>500 USDT</Text>
          <Text style={styles.sellMeta}>You sell</Text>
        </View>
        <Text style={styles.sellNaira}>₦792,610</Text>
      </View>
      <View style={styles.paid}>
        <Text style={styles.paidText}>Paid to GTBank · 3 min</Text>
      </View>
    </View>
  );
}

function UsdPreview() {
  return (
    <View style={styles.usdCard}>
      <Text style={styles.usdKicker}>USD account</Text>
      <Text style={styles.usdBal}>$4,286.40</Text>
      <Text style={styles.usdMeta}>ACH · Wire · 30+ platforms</Text>
    </View>
  );
}

function CardPreview() {
  return (
    <View style={styles.cards}>
      <View style={styles.cardBack}>
        <VirtualCard last4="5512" theme="metal" network="mastercard" />
      </View>
      <View style={styles.cardFront}>
        <VirtualCard last4="2041" theme="cobalt" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: spacing.lg },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 44,
  },
  skip: { color: colors.muted, fontWeight: "600", fontFamily: fonts.textSemi, fontSize: 15 },
  body: { flex: 1, justifyContent: "space-between", paddingBottom: spacing.md },
  visual: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 280 },
  copy: { gap: 12, alignItems: "center" },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    letterSpacing: -0.6,
    textAlign: "center",
  },
  bodyText: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 24,
    fontFamily: fonts.text,
    textAlign: "center",
  },
  dots: { flexDirection: "row", gap: 6, justifyContent: "center" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.surface2 },
  dotOn: { width: 24, backgroundColor: colors.brand },
  foot: { paddingBottom: 20 },
  primary: {
    minHeight: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: colors.onBrand, fontWeight: "700", fontFamily: fonts.textBold },
  sellCard: {
    width: 280,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    shadowColor: "#0b0d17",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  sellRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  coin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#26a17b",
    alignItems: "center",
    justifyContent: "center",
  },
  coinText: { color: "#fff", fontWeight: "800", fontFamily: fonts.textBold },
  sellAmt: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold, fontSize: 16 },
  sellMeta: { color: colors.muted, fontFamily: fonts.text, fontSize: 13 },
  sellNaira: { color: colors.ink, fontWeight: "800", fontFamily: fonts.displayExtra, fontSize: 16 },
  paid: {
    alignSelf: "flex-start",
    backgroundColor: "#e8f8ef",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  paidText: { color: "#0f7a45", fontWeight: "600", fontFamily: fonts.textSemi, fontSize: 13 },
  usdCard: {
    width: 290,
    backgroundColor: colors.brand,
    borderRadius: 20,
    padding: 20,
  },
  usdKicker: { color: "rgba(255,255,255,0.8)", fontFamily: fonts.text, fontSize: 13 },
  usdBal: {
    color: "#fff",
    fontSize: 32,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
    marginVertical: 8,
  },
  usdMeta: { color: "rgba(255,255,255,0.8)", fontFamily: fonts.text, fontSize: 13 },
  cards: { width: 300, height: 280 },
  cardBack: {
    position: "absolute",
    right: 0,
    top: 10,
    width: 250,
    transform: [{ rotate: "8deg" }],
  },
  cardFront: {
    position: "absolute",
    left: 0,
    bottom: 10,
    width: 270,
    transform: [{ rotate: "-6deg" }],
  },
});
