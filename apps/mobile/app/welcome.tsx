import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { t } from "@/lib/content";
import { BitajoMark } from "@/lib/Icon";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function WelcomeScreen() {
  return (
    <View style={styles.root}>
      <StatusBar style="light" />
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
  safe: { flex: 1 },
  body: {
    flex: 1,
    justifyContent: "flex-end",
    padding: spacing.lg,
    gap: 14,
  },
  headline: {
    color: colors.onBrand,
    fontSize: 40,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
    letterSpacing: -1,
    lineHeight: 44,
  },
  lead: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 16,
    fontFamily: fonts.text,
  },
  foot: { padding: spacing.lg, paddingBottom: 30, gap: 10 },
  lime: {
    minHeight: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.lime,
    alignItems: "center",
    justifyContent: "center",
  },
  limeText: {
    color: colors.limeInk,
    fontWeight: "700",
    fontSize: 16,
    fontFamily: fonts.textBold,
  },
  ghost: {
    minHeight: 54,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  ghostText: {
    color: colors.onBrand,
    fontWeight: "600",
    fontSize: 16,
    fontFamily: fonts.textSemi,
  },
});
