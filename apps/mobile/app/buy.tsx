import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { isFeatureEnabled, t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { AmountBox, AssetSelect, Chips, Header, Panel, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const RATE = 1611;
const BALANCE = 184250;
const ASSETS = [
  { symbol: "USDT", name: "Tether" },
  { symbol: "BTC", name: "Bitcoin" },
  { symbol: "ETH", name: "Ether" },
];

export default function BuyScreen() {
  const [pay, setPay] = useState("150000");
  const [asset, setAsset] = useState("USDT");
  const [seconds, setSeconds] = useState(28);
  const payNum = Number(pay.replace(/,/g, "")) || 0;
  const get = payNum / RATE;

  useEffect(() => {
    if (!isFeatureEnabled("buy")) router.replace("/(tabs)");
  }, []);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => (s <= 1 ? 28 : s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  function setPct(pct: number) {
    setPay(String(Math.round((BALANCE * pct) / 100)));
  }

  return (
    <Screen>
      <Header title={t("mobile.buy.title")} onBack={() => router.back()} />
      <AssetSelect assets={ASSETS} value={asset} onChange={setAsset} />
      <AmountBox
        label={t("mobile.buy.youPay")}
        prefix="₦"
        value={pay}
        onChangeText={setPay}
        suffix="NGN"
        hint={`Balance ₦${BALANCE.toLocaleString()}.00`}
        keyboardType="number-pad"
      />
      <Chips
        options={[
          { id: "25", label: "25%" },
          { id: "50", label: "50%" },
          { id: "75", label: "75%" },
          { id: "100", label: t("mobile.chip.max") },
        ]}
        value={
          payNum === Math.round((BALANCE * 25) / 100)
            ? "25"
            : payNum === Math.round((BALANCE * 50) / 100)
              ? "50"
              : payNum === Math.round((BALANCE * 75) / 100)
                ? "75"
                : payNum === BALANCE
                  ? "100"
                  : undefined
        }
        onChange={(id) => setPct(Number(id))}
      />
      <View style={styles.swap}>
        <View style={styles.swapBtn}>
          <Icon name="swap" color={colors.ink} />
        </View>
      </View>
      <AmountBox label={t("mobile.buy.youGet")} value={get.toFixed(2)} suffix={asset} />
      <Panel soft>
        <Row label={t("mobile.buy.rate")} value={`1 ${asset} = ₦${RATE.toLocaleString()}`} />
        <Row label={t("mobile.buy.fee")} value={t("mobile.buy.feeIncluded")} />
        <Row
          label={t("mobile.buy.quoteExpires")}
          value={`0:${String(seconds).padStart(2, "0")}`}
          up
        />
      </Panel>
      <PrimaryButton
        label={t("mobile.buy.review")}
        onPress={() =>
          router.push({
            pathname: "/buy-review",
            params: {
              pay: String(payNum),
              get: get.toFixed(2),
              asset,
            },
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
