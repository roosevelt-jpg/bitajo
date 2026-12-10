import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Header, Panel, Screen } from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const OPTIONS = [
  { id: "deposits", key: "mobile.notifSettings.deposits", defaultOn: true },
  { id: "cardCharges", key: "mobile.notifSettings.cardCharges", defaultOn: true },
  { id: "loginAlerts", key: "mobile.notifSettings.loginAlerts", defaultOn: true },
  { id: "priceAlerts", key: "mobile.notifSettings.priceAlerts", defaultOn: true },
  { id: "offers", key: "mobile.notifSettings.offers", defaultOn: false },
] as const;

export default function NotifSettingsScreen() {
  const [on, setOn] = useState<Record<string, boolean>>(
    Object.fromEntries(OPTIONS.map((o) => [o.id, o.defaultOn])),
  );

  return (
    <Screen>
      <Header title={t("mobile.notifSettings.title")} onBack={() => router.back()} />
      <Panel soft>
        {OPTIONS.map((opt) => (
          <Pressable
            key={opt.id}
            style={styles.row}
            onPress={() => setOn((s) => ({ ...s, [opt.id]: !s[opt.id] }))}
          >
            <Text style={styles.label}>{t(opt.key)}</Text>
            <View style={[styles.track, on[opt.id] && styles.trackOn]}>
              <View style={[styles.thumb, on[opt.id] && styles.thumbOn]} />
            </View>
          </Pressable>
        ))}
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  label: {
    color: colors.ink,
    fontFamily: fonts.textSemi,
    fontWeight: "600",
    flex: 1,
    paddingRight: 12,
  },
  track: {
    width: 48,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.surface2,
    padding: 3,
    justifyContent: "center",
  },
  trackOn: { backgroundColor: colors.brand },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.bg,
  },
  thumbOn: { alignSelf: "flex-end" },
});
