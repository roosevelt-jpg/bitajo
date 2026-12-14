import { Linking, StyleSheet, Text, View } from "react-native";
import { t, useAppConfig } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Button } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";
import { needsForceUpdate } from "@/lib/version";

export default function MaintenanceScreen() {
  const config = useAppConfig();
  const forceUpdate = needsForceUpdate(config.minSupportedVersion);
  const title = forceUpdate
    ? t("mobile.maintenance.updateTitle")
    : t("mobile.maintenance.backTitle");
  const body = forceUpdate ? config.forceUpdateMessage : config.maintenanceMessage;
  const storeUrl = config.iosStoreUrl || config.androidStoreUrl || "https://sawamoney.com";

  return (
    <View style={styles.root}>
      <View style={styles.stamp}>
        <Icon name={forceUpdate ? "download" : "clock"} size={40} color={colors.brand} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {forceUpdate ? (
        <Button
          label={t("mobile.maintenance.openStore")}
          onPress={() => void Linking.openURL(storeUrl)}
          variant="primary"
          block
        />
      ) : null}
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
    backgroundColor: colors.brandSoft,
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
