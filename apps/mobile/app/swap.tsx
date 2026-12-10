import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon } from "@/lib/Icon";
import { PinConfirmSheet } from "@/lib/pin";
import { Field, Header, Muted, Panel, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const BTC_USDT = 95648.64;

export default function SwapScreen() {
  const [from, setFrom] = useState("0.005");
  const [pinOpen, setPinOpen] = useState(false);
  const to = (Number(from) || 0) * BTC_USDT;

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: "Swap complete",
        body: `${from} BTC → ${to.toFixed(2)} USDT`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title="Swap" onBack={() => router.back()} />
      <Panel soft>
        <Muted>From</Muted>
        <View style={styles.amtRow}>
          <Field
            keyboardType="decimal-pad"
            value={from}
            onChangeText={setFrom}
            style={styles.amtInput}
          />
          <Text style={styles.asset}>BTC</Text>
        </View>
        <Muted>{`≈ $${((Number(from) || 0) * 96420).toFixed(2)}`}</Muted>
      </Panel>
      <View style={styles.swap}>
        <View style={styles.swapBtn}>
          <Icon name="swap" color={colors.ink} />
        </View>
      </View>
      <Panel soft>
        <Muted>To</Muted>
        <Text style={styles.get}>{to.toFixed(2)} USDT</Text>
      </Panel>
      <Panel soft>
        <Row label="Rate" value={`1 BTC = ${BTC_USDT.toLocaleString()} USDT`} />
        <Row label="Fee" value="Included" />
      </Panel>
      <PrimaryButton label="Swap now" onPress={() => setPinOpen(true)} />
      <PinConfirmSheet
        visible={pinOpen}
        title="Confirm with PIN"
        subtitle="Swap BTC → USDT"
        onCancel={() => setPinOpen(false)}
        onConfirm={confirm}
      />
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowL}>{label}</Text>
      <Text style={styles.rowV}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  amtRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  amtInput: { flex: 1, fontSize: 28, fontWeight: "800", borderWidth: 0, paddingHorizontal: 0 },
  asset: { color: colors.muted, fontWeight: "700", fontFamily: fonts.textBold },
  swap: { alignItems: "center" },
  swapBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  get: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    marginTop: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  rowL: { color: colors.muted, fontFamily: fonts.text },
  rowV: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textSemi },
});
