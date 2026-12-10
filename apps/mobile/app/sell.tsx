import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { PinConfirmSheet } from "@/lib/pin";
import { Field, Header, Muted, Panel, Pill, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const RATE = 1585.22;
const AVAILABLE = 2140;

export default function SellScreen() {
  const [amount, setAmount] = useState("500");
  const [payout, setPayout] = useState<"bank" | "wallet">("bank");
  const [pinOpen, setPinOpen] = useState(false);
  const receive = useMemo(() => (Number(amount) || 0) * RATE, [amount]);

  function setPct(pct: number) {
    setAmount(String(Math.round((AVAILABLE * pct) / 100)));
  }

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: "Sell submitted",
        body: `${amount} USDT → ₦${receive.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title="Sell crypto" onBack={() => router.back()} />
      <Panel soft>
        <Muted>You sell</Muted>
        <View style={styles.amtRow}>
          <Field
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            style={styles.amtInput}
          />
          <Text style={styles.asset}>USDT</Text>
        </View>
        <Muted>{`Available ${AVAILABLE.toLocaleString()} USDT`}</Muted>
      </Panel>
      <View style={styles.chips}>
        {[25, 50, 75, 100].map((p) => (
          <Pill
            key={p}
            label={p === 100 ? "Max" : `${p}%`}
            active={Number(amount) === Math.round((AVAILABLE * p) / 100)}
            onPress={() => setPct(p)}
          />
        ))}
      </View>
      <Panel soft>
        <Muted>You receive</Muted>
        <Text style={styles.get}>
          ₦{receive.toLocaleString(undefined, { maximumFractionDigits: 0 })}
        </Text>
      </Panel>
      <Muted>Pay out to</Muted>
      <Pressable
        style={[styles.choice, payout === "bank" && styles.choiceOn]}
        onPress={() => setPayout("bank")}
      >
        <Text style={styles.choiceT}>GTBank •••• 6789 · Ada Okafor</Text>
      </Pressable>
      <Pressable
        style={[styles.choice, payout === "wallet" && styles.choiceOn]}
        onPress={() => setPayout("wallet")}
      >
        <Text style={styles.choiceT}>Naira wallet (instant)</Text>
      </Pressable>
      <Panel soft>
        <Row label="Rate" value={`₦${RATE.toLocaleString()} / USDT`} />
        <Row label="Arrives" value="About 5 min" />
      </Panel>
      <PrimaryButton label={`Sell ${amount || "0"} USDT`} onPress={() => setPinOpen(true)} />
      <PinConfirmSheet
        visible={pinOpen}
        title="Confirm with PIN"
        subtitle={`Sell ${amount} USDT`}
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
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  get: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    marginTop: 4,
  },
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
