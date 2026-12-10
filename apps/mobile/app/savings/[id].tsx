import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Button,
  Header,
  Muted,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

const VAULTS: Record<
  string,
  { name: string; saved: number; target: number; rate: string; unlocks: string; auto: string; interest: string }
> = {
  japa: {
    name: "Japa fund",
    saved: 1200,
    target: 5000,
    rate: "7% p.a.",
    unlocks: "Apr 14, 2027",
    auto: "$50 every Friday",
    interest: "+$14.10",
  },
  emergency: {
    name: "Emergency",
    saved: 640,
    target: 1000,
    rate: "4% p.a.",
    unlocks: "Anytime",
    auto: "$25 every week",
    interest: "+$4.12",
  },
};

export default function VaultDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vault = VAULTS[id ?? ""] ?? {
    name: id ?? "Vault",
    saved: 0,
    target: 1000,
    rate: "4% p.a.",
    unlocks: "Anytime",
    auto: "Off",
    interest: "$0.00",
  };
  const pct = Math.max(0, Math.min(100, (vault.saved / vault.target) * 100));
  const [note, setNote] = useState<string | null>(null);

  return (
    <Screen>
      <Header title={vault.name} onBack={() => router.back()} />
      <View style={styles.ringWrap}>
        <View style={[styles.ring, { borderColor: colors.brand }]}>
          <View
            style={[
              styles.ringFill,
              {
                // visual stand-in for conic progress
                borderTopColor: colors.brand,
                borderRightColor: pct > 25 ? colors.brand : colors.surface2,
                borderBottomColor: pct > 50 ? colors.brand : colors.surface2,
                borderLeftColor: pct > 75 ? colors.brand : colors.surface2,
              },
            ]}
          />
          <View style={styles.ringInner}>
            <Text style={styles.amt}>${vault.saved.toLocaleString()}</Text>
            <Muted>{`of $${vault.target.toLocaleString()}`}</Muted>
          </View>
        </View>
      </View>

      <Panel soft>
        <Row label="Rate" value={vault.rate} />
        <Row label="Unlocks" value={vault.unlocks} />
        <Row label="Auto-save" value={vault.auto} />
        <Row label="Interest so far" value={vault.interest} up />
      </Panel>

      {note ? <Muted>{note}</Muted> : null}

      <View style={styles.actions}>
        <PrimaryButton label="Top up" onPress={() => setNote("Added $50 (demo)")} />
        <Button
          label="Withdraw"
          variant="ghost"
          block
          onPress={() => setNote(`Locked until ${vault.unlocks}`)}
        />
      </View>
    </Screen>
  );
}

function Row({
  label,
  value,
  up,
}: {
  label: string;
  value: string;
  up?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, up && { color: colors.up }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ringWrap: { alignItems: "center", marginVertical: spacing.md },
  ring: {
    width: 180,
    height: 180,
    borderRadius: 90,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  ringFill: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 14,
  },
  ringInner: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  amt: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  label: { color: colors.muted, fontFamily: fonts.text },
  value: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textSemi },
  actions: { gap: 10, marginTop: spacing.sm },
});
