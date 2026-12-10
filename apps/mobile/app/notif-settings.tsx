import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Header, Panel, Screen } from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const OPTIONS = [
  "Deposits and payouts",
  "Card charges",
  "Login alerts",
  "Price alerts",
  "Offers and news",
] as const;

export default function NotifSettingsScreen() {
  const [on, setOn] = useState<Record<string, boolean>>({
    "Deposits and payouts": true,
    "Card charges": true,
    "Login alerts": true,
    "Price alerts": true,
    "Offers and news": false,
  });

  return (
    <Screen>
      <Header title="Notifications" onBack={() => router.back()} />
      <Panel soft>
        {OPTIONS.map((label) => (
          <Pressable
            key={label}
            style={styles.row}
            onPress={() => setOn((s) => ({ ...s, [label]: !s[label] }))}
          >
            <Text style={styles.label}>{label}</Text>
            <View style={[styles.track, on[label] && styles.trackOn]}>
              <View style={[styles.thumb, on[label] && styles.thumbOn]} />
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
  label: { color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600", flex: 1, paddingRight: 12 },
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
