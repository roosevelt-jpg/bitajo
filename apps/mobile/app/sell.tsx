import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { isFeatureEnabled, t } from "@/lib/content";
import { PinConfirmSheet } from "@/lib/pin";
import {
  AmountBox,
  Chips,
  Header,
  Muted,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const RATE = 1585.22;
const AVAILABLE = 2140;

export default function SellScreen() {
  const [amount, setAmount] = useState("500");
  const [payout, setPayout] = useState<"bank" | "wallet">("bank");
  const [seconds, setSeconds] = useState(28);
  const [pinOpen, setPinOpen] = useState(false);
  const receive = useMemo(() => (Number(amount) || 0) * RATE, [amount]);

  useEffect(() => {
    if (!isFeatureEnabled("sell")) router.replace("/(tabs)");
  }, []);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => (s <= 1 ? 28 : s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  function setPct(pct: number) {
    setAmount(String(Math.round((AVAILABLE * pct) / 100)));
  }

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: t("mobile.sell.success"),
        body: `${amount} USDT → ₦${receive.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title={t("mobile.sell.title")} onBack={() => router.back()} />
      <AmountBox
        label={t("mobile.sell.youSell")}
        value={amount}
        onChangeText={setAmount}
        suffix="USDT"
        hint={`Available ${AVAILABLE.toLocaleString()} USDT`}
      />
      <Chips
        options={[
          { id: "25", label: "25%" },
          { id: "50", label: "50%" },
          { id: "75", label: "75%" },
          { id: "100", label: t("mobile.chip.max") },
        ]}
        value={
          Number(amount) === Math.round((AVAILABLE * 25) / 100)
            ? "25"
            : Number(amount) === Math.round((AVAILABLE * 50) / 100)
              ? "50"
              : Number(amount) === Math.round((AVAILABLE * 75) / 100)
                ? "75"
                : Number(amount) === AVAILABLE
                  ? "100"
                  : undefined
        }
        onChange={(id) => setPct(Number(id))}
      />
      <AmountBox
        label={t("mobile.sell.youReceive")}
        value={receive.toLocaleString(undefined, { maximumFractionDigits: 0 })}
        prefix="₦"
        suffix="NGN"
      />
      <Muted>{t("mobile.sell.payout")}</Muted>
      <Pressable
        style={[styles.choice, payout === "bank" && styles.choiceOn]}
        onPress={() => setPayout("bank")}
      >
        <Text style={styles.choiceT}>{t("mobile.sell.payout.bank")}</Text>
      </Pressable>
      <Pressable
        style={[styles.choice, payout === "wallet" && styles.choiceOn]}
        onPress={() => setPayout("wallet")}
      >
        <Text style={styles.choiceT}>{t("mobile.sell.payout.wallet")}</Text>
      </Pressable>
      <Panel soft>
        <Row label={t("mobile.buy.rate")} value={`₦${RATE.toLocaleString()} / USDT`} />
        <Row
          label={t("mobile.send.bank.arrives")}
          value={t("mobile.send.bank.arrivesValue")}
        />
        <Row
          label={t("mobile.buy.quoteExpires")}
          value={`0:${String(seconds).padStart(2, "0")}`}
          up
        />
      </Panel>
      <PrimaryButton
        label={t("mobile.sell.cta", { amount: amount || "0" })}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={t("mobile.sell.pinSub", { amount })}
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
  choice: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 14,
  },
  choiceOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  choiceT: { color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600" },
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
