import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { CmsImage } from "@/lib/CmsImage";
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
      <View style={styles.body}>
        {slide.id === "3" || i === slides.length - 1 ? (
          <View style={{ height: 240, width: "100%" }}>
            <View style={{ position: "absolute", right: 8, top: 8, width: 230, transform: [{ rotate: "8deg" }] }}>
              <VirtualCard last4="5512" theme="metal" network="mastercard" />
            </View>
            <View style={{ position: "absolute", left: 0, bottom: 8, width: 250, transform: [{ rotate: "-6deg" }] }}>
              <VirtualCard last4="2041" theme="cobalt" />
            </View>
          </View>
        ) : (
          <CmsImage k={`mobile.intro.${slide.id}.visual`} height={220} />
        )}
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.bodyText}>{slide.body}</Text>
      </View>
      <View style={styles.dots}>
        {slides.map((s, idx) => (
          <View key={s.id} style={[styles.dot, idx === i && styles.dotOn]} />
        ))}
      </View>
      <View style={styles.foot}>
        <Pressable style={styles.primary} onPress={next}>
          <Text style={styles.primaryText}>
            {i < slides.length - 1
              ? t("mobile.onboarding.continue")
              : t("mobile.onboarding.start")}
          </Text>
        </Pressable>
        <Pressable onPress={() => router.replace("/welcome")}>
          <Text style={styles.skip}>{t("mobile.onboarding.skip")}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg },
  body: { flex: 1, justifyContent: "center", gap: 16 },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    letterSpacing: -0.8,
  },
  bodyText: { color: colors.muted, fontSize: 16, lineHeight: 24, fontFamily: fonts.text },
  dots: { flexDirection: "row", gap: 6, justifyContent: "center", marginBottom: spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.surface2 },
  dotOn: { width: 24, backgroundColor: colors.brand },
  foot: { gap: 12, paddingBottom: 20 },
  primary: {
    minHeight: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: colors.onBrand, fontWeight: "700", fontFamily: fonts.textBold },
  skip: { textAlign: "center", color: colors.muted, fontWeight: "600", fontFamily: fonts.textSemi },
});
