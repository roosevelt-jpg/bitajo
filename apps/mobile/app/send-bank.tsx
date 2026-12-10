import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { PinConfirmSheet } from "@/lib/pin";
import {
  Field,
  Header,
  Muted,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const BANKS = ["Access Bank", "GTBank", "Zenith", "Kuda", "Opay", "Moniepoint"] as const;

export default function SendBankScreen() {
  const [bank, setBank] = useState<(typeof BANKS)[number]>("Access Bank");
  const [account, setAccount] = useState("0091221022");
  const [amount, setAmount] = useState("75000");
  const [narration, setNarration] = useState("");
  const [save, setSave] = useState(true);
  const [pinOpen, setPinOpen] = useState(false);
  const resolved = account.length >= 10 ? "CHIOMA NWOSU" : null;
  const naira = Number(amount.replace(/,/g, "")) || 0;

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: "Transfer sent",
        body: `₦${naira.toLocaleString()} to ${bank}${save ? " · saved beneficiary" : ""}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title="Bank transfer" onBack={() => router.back()} />
      <Muted>Bank</Muted>
      <View style={styles.banks}>
        {BANKS.map((b) => (
          <Pressable
            key={b}
            style={[styles.bank, bank === b && styles.bankOn]}
            onPress={() => setBank(b)}
          >
            <Text style={[styles.bankT, bank === b && { color: colors.brand }]}>{b}</Text>
          </Pressable>
        ))}
      </View>
      <Field
        value={account}
        onChangeText={setAccount}
        keyboardType="number-pad"
        placeholder="Account number"
      />
      {resolved ? <Text style={styles.hint}>{resolved}</Text> : null}
      <Field
        value={amount}
        onChangeText={setAmount}
        keyboardType="number-pad"
        placeholder="Amount"
      />
      <Muted>Balance ₦184,250.00 · Fee ₦50</Muted>
      <Field
        value={narration}
        onChangeText={setNarration}
        placeholder="What's it for?"
      />
      <Pressable style={styles.check} onPress={() => setSave((v) => !v)}>
        <View style={[styles.box, save && styles.boxOn]} />
        <Muted>Save beneficiary</Muted>
      </Pressable>
      <Panel soft>
        <Row label="You send" value={`₦${naira.toLocaleString()}`} />
        <Row label="Arrives" value="About 5 min" />
      </Panel>
      <PrimaryButton
        label={`Send ₦${naira.toLocaleString()}`}
        disabled={!resolved || naira <= 0}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title="Confirm with PIN"
        subtitle={`Send ₦${naira.toLocaleString()} via ${bank}`}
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
  banks: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bank: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  bankOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  bankT: { color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600", fontSize: 13 },
  hint: { color: colors.up, fontFamily: fonts.textSemi, fontWeight: "600", marginTop: -4 },
  check: { flexDirection: "row", alignItems: "center", gap: 10 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.line,
  },
  boxOn: { backgroundColor: colors.brand, borderColor: colors.brand },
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
