import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { registerForPushNotificationsAsync } from "@/lib/push";
import { Icon } from "@/lib/Icon";
import { Button, Muted, Screen, Title } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

export default function NotifPermissionScreen() {
  async function allow() {
    try {
      await registerForPushNotificationsAsync();
    } catch {
      // continue even if permission denied / unavailable
    }
    router.replace("/profile-setup");
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <View style={styles.stamp}>
          <Icon name="bell" size={40} color={colors.brand} />
        </View>
        <Title>{t("mobile.notif.title")}</Title>
        <Muted>{t("mobile.notif.lead")}</Muted>
      </View>
      <Button
        label={t("mobile.notif.allow")}
        onPress={() => void allow()}
        variant="primary"
        block
      />
      <Button
        label={t("mobile.notif.later")}
        onPress={() => router.replace("/profile-setup")}
        variant="ghost"
        block
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: spacing.md, marginVertical: 48 },
  stamp: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
