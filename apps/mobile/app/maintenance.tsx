import { Linking, StyleSheet, Text, View } from "react-native";
import { useAppConfig } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Button } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

function needsForceUpdate(minSupported: string, installed = "1.0.0") {
  const parse = (v: string) => v.split(".").map((n) => Number(n) || 0);
  const a = parse(minSupported);
  const b = parse(installed);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

export default function MaintenanceScreen() {
  const config = useAppConfig();
  const forceUpdate = needsForceUpdate(config.minSupportedVersion);
  const title = forceUpdate ? "Update required" : "We'll be right back";
  const body = forceUpdate ? config.forceUpdateMessage : config.maintenanceMessage;
  const storeUrl = config.iosStoreUrl || config.androidStoreUrl || "https://bitajo.app";

  return (
    <View style={styles.root}>
      <View style={styles.stamp}>
        <Icon name={forceUpdate ? "download" : "clock"} size={40} color={colors.brand} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {forceUpdate ? (
        <Button
          label="Open App Store"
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
