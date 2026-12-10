import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Icon } from "@/lib/Icon";
import { Button, Header, Muted, Panel, Screen, Title } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function ReceiptScreen() {
  const { ref } = useLocalSearchParams<{ ref: string }>();
  const code = ref ?? "BTJ-DEMO";

  return (
    <Screen>
      <Header title="Receipt" onBack={() => router.back()} />
      <View style={styles.ticket}>
        <View style={styles.stamp}>
          <Icon name="check" color={colors.up} size={28} />
        </View>
        <Title>Payment sent</Title>
        <Muted>{code}</Muted>
        <Panel soft style={{ width: "100%", marginTop: spacing.md }}>
          <Row label="Amount" value="₦792,610.00" />
          <Row label="To" value="GTBank •••• 6789" />
          <Row label="Fee" value="₦0.00" />
          <Row label="Status" value="Completed" />
        </Panel>
        <View style={styles.perforation} />
        <Muted>Sample receipt · live data from history when wired.</Muted>
      </View>
      <Button label="Share" onPress={() => undefined} variant="ghost" block icon="upload" />
      <Button label="Done" onPress={() => router.replace("/(tabs)")} variant="primary" block />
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
  ticket: {
    alignItems: "center",
    gap: 8,
    paddingVertical: spacing.lg,
  },
  stamp: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.upSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  perforation: {
    width: "100%",
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: colors.line,
    marginVertical: spacing.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  label: { color: colors.muted, fontFamily: fonts.text },
  value: { color: colors.ink, fontWeight: "600", fontFamily: fonts.textSemi },
});
