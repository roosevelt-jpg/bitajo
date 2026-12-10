import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon } from "@/lib/Icon";
import { AmountBox, Header, Panel, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const RATE = 1611;

export default function BuyScreen() {
  const [pay, setPay] = useState("150000");
  const [seconds, setSeconds] = useState(28);
  const get = (Number(pay.replace(/,/g, "")) || 0) / RATE;

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => (s <= 1 ? 28 : s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <Screen>
      <Header title="Buy crypto" onBack={() => router.back()} />
      <AmountBox
        label="You pay"
        prefix="₦"
        value={pay}
        onChangeText={setPay}
        suffix="NGN"
        hint="Balance ₦184,250.00"
        keyboardType="number-pad"
      />
      <View style={styles.swap}>
        <View style={styles.swapBtn}>
          <Icon name="swap" color={colors.ink} />
        </View>
      </View>
      <AmountBox label="You get" value={get.toFixed(2)} suffix="USDT" />
      <Panel soft>
        <Row label="Rate" value={`1 USDT = ₦${RATE.toLocaleString()}`} />
        <Row label="Fee" value="Included" />
        <Row label="Quote expires" value={`0:${String(seconds).padStart(2, "0")}`} up />
      </Panel>
      <PrimaryButton
        label="Review"
        onPress={() =>
          router.push({
            pathname: "/buy-review",
            params: { pay: String(Number(pay.replace(/,/g, "")) || 0), get: get.toFixed(2) },
          })
        }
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
  swap: { alignItems: "center", marginVertical: 4 },
  swapBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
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
