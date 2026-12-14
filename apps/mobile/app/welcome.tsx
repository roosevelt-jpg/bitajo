import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { getMedia, t } from "@/lib/content";
import { BitajoMark } from "@/lib/Icon";
import { colors, fonts, radius, spacing } from "@/lib/theme";

const LOCAL_WELCOME = require("../assets/welcome-transaction.jpg");

export default function WelcomeScreen() {
  const media = getMedia("mobile.welcome.background");
  const source = media.url ? { uri: media.url } : LOCAL_WELCOME;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Image
        source={source}
        accessibilityLabel={media.alt ?? t("mobile.welcome.photoAlt")}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
      />
      <View style={styles.scrimTop} />
      <View style={styles.scrimMid} />
      <View style={styles.scrimBottom} />
      <SafeAreaView style={styles.safe}>
        <View style={styles.body}>
          <BitajoMark size={56} />
          <Text style={styles.headline}>{t("mobile.welcome.headline")}</Text>
          <Text style={styles.lead}>{t("mobile.welcome.lead")}</Text>
        </View>
        <View style={styles.foot}>
          <Pressable style={styles.lime} onPress={() => router.push("/signup")}>
            <Text style={styles.limeText}>{t("mobile.welcome.create")}</Text>
          </Pressable>
          <Pressable style={styles.ghost} onPress={() => router.push("/login")}>
            <Text style={styles.ghostText}>{t("mobile.welcome.login")}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.brand },
  scrimTop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(11,13,23,0.18)",
  },
  scrimMid: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "58%",
    backgroundColor: "rgba(11,13,23,0.42)",
  },
  scrimBottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "42%",
    backgroundColor: "rgba(11,13,23,0.55)",
  },
  safe: { flex: 1 },
  body: {
    flex: 1,
    justifyContent: "flex-end",
    padding: spacing.lg,
    gap: 14,
  },
  headline: {
    color: colors.onBrand,
    fontSize: 32,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
    letterSpacing: -1,
    lineHeight: 36,
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  lead: {
    color: "rgba(255,255,255,0.92)",
    fontSize: 15,
    fontFamily: fonts.text,
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  foot: { padding: spacing.lg, paddingBottom: 30, gap: 10 },
  lime: {
    minHeight: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.lime,
    alignItems: "center",
    justifyContent: "center",
  },
  limeText: {
    color: colors.limeInk,
    fontWeight: "700",
    fontSize: 15,
    fontFamily: fonts.textBold,
  },
  ghost: {
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.55)",
    backgroundColor: "rgba(11,13,23,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  ghostText: {
    color: colors.onBrand,
    fontWeight: "600",
    fontSize: 15,
    fontFamily: fonts.textSemi,
  },
});
