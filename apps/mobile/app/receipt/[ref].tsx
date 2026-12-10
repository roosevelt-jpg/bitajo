import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Icon } from "@/lib/Icon";
import { Button, Header, Muted, Screen } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function ReceiptScreen() {
  const { ref } = useLocalSearchParams<{ ref: string }>();
  const code = ref ?? "BTJ-24D9-7781";

  return (
    <Screen>
      <Header
        title="Receipt"
        onBack={() => router.back()}
        right={
          <Pressable
            onPress={() => undefined}
            accessibilityLabel="Share"
            hitSlop={8}
            style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
          >
            <Icon name="send" color={colors.ink} />
          </Pressable>
        }
      />
      <View style={styles.stub}>
        <View style={styles.top}>
          <View style={styles.stamp}>
            <Icon name="check" color={colors.up} size={28} />
          </View>
          <Muted>You sold 500 USDT</Muted>
          <Text style={styles.big}>₦792,610.00</Text>
          <View style={styles.pill}>
            <Text style={styles.pillT}>Completed</Text>
          </View>
        </View>
        <View style={styles.perf} />
        <View style={styles.bot}>
          <Row label="Reference" value={code} />
          <Row label="Date" value="Dec 10, 11:02" />
          <Row label="Rate" value="₦1,585.22" />
          <Row label="Paid to" value="GTBank •••• 6789" />
          <Row label="Session ID" value="000013261210" />
        </View>
      </View>
      <Button
        label="Report a problem"
        variant="ghost"
        block
        onPress={() => router.push("/support")}
      />
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stub: {
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    overflow: "hidden",
    marginVertical: spacing.md,
  },
  top: {
    alignItems: "center",
    gap: 8,
    padding: spacing.lg,
  },
  stamp: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.upSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  big: {
    fontSize: 32,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
  },
  pill: {
    backgroundColor: colors.upSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  pillT: { color: colors.up, fontWeight: "700", fontFamily: fonts.textBold, fontSize: 12 },
  perf: {
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: colors.line,
    marginHorizontal: spacing.md,
  },
  bot: { padding: spacing.lg, gap: 2 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  label: { color: colors.muted, fontFamily: fonts.text },
  value: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textSemi },
});
