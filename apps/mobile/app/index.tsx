import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { bootstrapSession, establishSession } from "@/lib/session";
import { unlockWithBiometrics } from "@/lib/biometrics";
import { getAppConfig, syncMobileContent, t } from "@/lib/content";
import { BitajoMark } from "@/lib/Icon";
import { colors, fonts, radius, spacing } from "@/lib/theme";
import { needsForceUpdate } from "@/lib/version";

export default function BootScreen() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void (async () => {
      await syncMobileContent();
      const config = getAppConfig();
      if (config.maintenanceMode || needsForceUpdate(config.minSupportedVersion)) {
        router.replace("/maintenance");
        return;
      }
      try {
        const unlocked = await unlockWithBiometrics();
        if (unlocked) {
          await establishSession({
            accessToken: unlocked.accessToken,
            userId: unlocked.userId,
          });
          router.replace("/(tabs)");
          return;
        }
        const userId = await bootstrapSession();
        if (userId) {
          router.replace("/(tabs)");
          return;
        }
        setReady(true);
      } catch {
        setReady(true);
      }
    })();
  }, []);

  if (!ready) {
    return (
      <View style={styles.splash}>
        <BitajoMark size={84} />
        <Text style={styles.logo}>{t("mobile.brand")}</Text>
        <ActivityIndicator color={colors.lime} style={{ marginTop: 24 }} />
      </View>
    );
  }

  return (
    <View style={styles.splash}>
      <View style={styles.center}>
        <BitajoMark size={84} />
        <Text style={styles.logo}>{t("mobile.brand")}</Text>
      </View>
      <Pressable style={styles.cta} onPress={() => router.replace("/onboarding")}>
        <Text style={styles.ctaText}>{t("mobile.splash.cta")}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    paddingBottom: 60,
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  logo: {
    color: colors.onBrand,
    fontSize: 34,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
    letterSpacing: -0.8,
  },
  cta: {
    alignSelf: "stretch",
    minHeight: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.lime,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaText: {
    color: colors.limeInk,
    fontWeight: "700",
    fontSize: 16,
    fontFamily: fonts.textBold,
  },
});
