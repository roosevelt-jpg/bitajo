import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { PinConfirmSheet } from "@/lib/pin";
import { Field, Header, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const ISPs = ["Spectranet", "Smile", "Swift", "IPNX"] as const;

export default function InternetScreen() {
  const [isp, setIsp] = useState<(typeof ISPs)[number]>("Spectranet");
  const [account, setAccount] = useState("SPX-20491");
  const [amount, setAmount] = useState("15000");
  const [pinOpen, setPinOpen] = useState(false);
  const naira = Number(amount.replace(/,/g, "")) || 0;

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: "Internet paid",
        body: `₦${naira.toLocaleString()} · ${isp} · ${account}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title="Internet" onBack={() => router.back()} />
      <Muted>Provider</Muted>
      {ISPs.map((p) => (
        <Pressable
          key={p}
          style={[styles.choice, isp === p && styles.choiceOn]}
          onPress={() => setIsp(p)}
        >
          <Text style={styles.choiceT}>{p}</Text>
        </Pressable>
      ))}
      <Field value={account} onChangeText={setAccount} placeholder="Account / router ID" />
      <Field
        value={amount}
        onChangeText={setAmount}
        keyboardType="number-pad"
        placeholder="Amount"
      />
      <PrimaryButton
        label={`Pay ₦${naira.toLocaleString()}`}
        disabled={naira <= 0}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title="Confirm with PIN"
        subtitle={`Pay ${isp} ₦${naira.toLocaleString()}`}
        onCancel={() => setPinOpen(false)}
        onConfirm={confirm}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  choice: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
  },
  choiceOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  choiceT: { color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600" },
});
