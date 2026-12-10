import { StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { t, useAppConfig } from "@/lib/content";
import { EmptyState, Header, IconButton, Screen } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function PaylinksScreen() {
  const flags = useAppConfig().featureFlags;
  if (!flags.paylinks) {
    return (
      <Screen>
        <Header title={t("mobile.paylinks.title")} onBack={() => router.back()} />
        <Text style={styles.disabled}>{t("mobile.paylinks.disabled")}</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Header
        title={t("mobile.paylinks.title")}
        onBack={() => router.back()}
        right={
          <IconButton
            name="plus"
            onPress={() => router.push("/paylink-new")}
            accessibilityLabel={t("mobile.paylinks.newA11y")}
          />
        }
      />
      <EmptyState
        icon="link"
        title={t("mobile.paylinks.empty.title")}
        body={t("mobile.paylinks.empty.body")}
        actionLabel={t("mobile.paylinks.newA11y")}
        onAction={() => router.push("/paylink-new")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  disabled: {
    color: colors.muted,
    fontFamily: fonts.text,
    marginTop: spacing.md,
  },
});
