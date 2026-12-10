import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon } from "@/lib/Icon";
import { PinConfirmSheet } from "@/lib/pin";
import {
  AmountBox,
  AssetSelect,
  Chips,
  Header,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const BTC_USDT = 95648.64;
const AVAILABLE = 0.0214;
const ASSETS = [
  { symbol: "BTC", name: "Bitcoin" },
  { symbol: "ETH", name: "Ether" },
  { symbol: "USDT", name: "Tether" },
];

export default function SwapScreen() {
  const [fromAsset, setFromAsset] = useState("BTC");
  const [toAsset, setToAsset] = useState("USDT");
  const [from, setFrom] = useState("0.005");
  const [seconds, setSeconds] = useState(28);
  const [pinOpen, setPinOpen] = useState(false);
  const to = (Number(from) || 0) * (fromAsset === "BTC" ? BTC_USDT : 3200);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => (s <= 1 ? 28 : s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  function setPct(pct: number) {
    const n = (AVAILABLE * pct) / 100;
    setFrom(n.toFixed(pct === 100 ? 4 : 3));
  }

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: "Swap complete",
        body: `${from} ${fromAsset} → ${to.toFixed(2)} ${toAsset}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title="Swap" onBack={() => router.back()} />
      <AssetSelect
        assets={ASSETS}
        value={fromAsset}
        onChange={(s) => {
          setFromAsset(s);
          if (s === toAsset) setToAsset(s === "USDT" ? "BTC" : "USDT");
        }}
      />
      <AmountBox
        label="From"
        value={from}
        onChangeText={setFrom}
        suffix={fromAsset}
        hint={`Available ${AVAILABLE} ${fromAsset}`}
      />
      <Chips
        options={[
          { id: "25", label: "25%" },
          { id: "50", label: "50%" },
          { id: "75", label: "75%" },
          { id: "100", label: "Max" },
        ]}
        onChange={(id) => setPct(Number(id))}
      />
      <View style={styles.swap}>
        <View style={styles.swapBtn}>
          <Icon name="swap" color={colors.ink} />
        </View>
      </View>
      <AmountBox label="To" value={to.toFixed(2)} suffix={toAsset} />
      <Panel soft>
        <Row
          label="Rate"
          value={`1 ${fromAsset} = ${
            fromAsset === "BTC" ? BTC_USDT.toLocaleString() : "3,200"
          } ${toAsset}`}
        />
        <Row label="Fee" value="Included" />
        <Row label="Quote expires" value={`0:${String(seconds).padStart(2, "0")}`} up />
      </Panel>
      <PrimaryButton label="Swap now" onPress={() => setPinOpen(true)} />
      <PinConfirmSheet
        visible={pinOpen}
        title="Confirm with PIN"
        subtitle={`Swap ${fromAsset} → ${toAsset}`}
        onCancel={() => setPinOpen(false)}
        onConfirm={confirm}
      />
    </Screen>
  );
}

function Row({ label, value, up }: { label: string; value: string; up?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowL}>{label}</Text>
      <Text style={[styles.rowV, up && { color: colors.up }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  swap: { alignItems: "center" },
  swapBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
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
