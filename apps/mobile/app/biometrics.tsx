import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { biometricsAvailable, enableBiometricUnlock } from "@/lib/biometrics";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Button, Header, Muted, Screen, Title } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

export default function BiometricsScreen() {
  async function enable() {
    const bio = await biometricsAvailable();
    if (bio.hardware && bio.enrolled) await enableBiometricUnlock();
    router.replace("/notif-permission");
  }

  return (
    <Screen>
      <Header title="" onBack={() => router.back()} />
      <View style={styles.hero}>
        <View style={styles.stamp}>
          <Icon name="shield" size={40} color={colors.brand} />
        </View>
        <Title>{t("mobile.biometrics.title")}</Title>
        <Muted>{t("mobile.biometrics.lead")}</Muted>
      </View>
      <Button
        label={t("mobile.biometrics.enable")}
        onPress={() => void enable()}
        variant="primary"
        block
      />
      <Button
        label={t("mobile.biometrics.skip")}
        onPress={() => router.replace("/notif-permission")}
        variant="ghost"
        block
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: spacing.md, marginVertical: 40 },
  stamp: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
