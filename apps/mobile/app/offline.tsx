import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Button } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function OfflineScreen() {
  return (
    <View style={styles.root}>
      <View style={styles.stamp}>
        <Icon name="wifi" size={40} color={colors.muted} />
      </View>
      <Text style={styles.title}>{t("mobile.offline.title")}</Text>
      <Text style={styles.body}>{t("mobile.offline.body")}</Text>
      <Button
        label={t("mobile.offline.retry")}
        onPress={() => router.replace("/(tabs)")}
        variant="primary"
        block
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    gap: 14,
  },
  stamp: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    textAlign: "center",
  },
  body: {
    color: colors.muted,
    textAlign: "center",
    fontFamily: fonts.text,
    marginBottom: 12,
  },
});
