import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon } from "@/lib/Icon";
import { Button, Muted, Panel, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

const STEPS = [
  { label: "BVN matched", done: true },
  { label: "ID uploaded", done: true },
  { label: "Face match", done: false, sub: "In review" },
] as const;

export default function KycPendingScreen() {
  return (
    <Screen>
      <View style={styles.center}>
        <View style={styles.stamp}>
          <Icon name="clock" size={40} color={colors.brand} />
        </View>
        <Text style={styles.h2}>{"We're checking your details"}</Text>
        <Muted>Usually about 5 minutes. We will notify you.</Muted>
        <Panel soft style={styles.timeline}>
          {STEPS.map((s) => (
            <View key={s.label} style={styles.ev}>
              <View style={[styles.dot, s.done ? styles.dotDone : styles.dotPending]}>
                {s.done ? <Icon name="check" size={14} color={colors.up} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.evT}>{s.label}</Text>
                {"sub" in s && s.sub ? <Muted>{s.sub}</Muted> : null}
              </View>
            </View>
          ))}
        </Panel>
      </View>
      <PrimaryButton label="Go to home" onPress={() => router.replace("/(tabs)")} />
      <Button
        label="Chat with support"
        variant="ghost"
        block
        onPress={() => router.push("/support")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  stamp: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  h2: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    textAlign: "center",
  },
  timeline: { width: "100%", gap: 4, marginTop: spacing.md },
  ev: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 10 },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  dotDone: { backgroundColor: colors.upSoft },
  dotPending: { backgroundColor: colors.surface2, borderWidth: 2, borderColor: colors.line },
  evT: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold },
});
