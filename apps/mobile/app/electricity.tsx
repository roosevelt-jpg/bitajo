import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { PinConfirmSheet } from "@/lib/pin";
import { Field, Header, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const DISTROS = ["Ikeja Electric (IKEDC)", "Eko Electric", "AEDC"] as const;

export default function ElectricityScreen() {
  const [distro, setDistro] = useState<(typeof DISTROS)[number]>(DISTROS[0]);
  const [mode, setMode] = useState<"Prepaid" | "Postpaid">("Prepaid");
  const [meter, setMeter] = useState("45071234589");
  const [amount, setAmount] = useState("10000");
  const [pinOpen, setPinOpen] = useState(false);
  const naira = Number(amount.replace(/,/g, "")) || 0;

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: "Electricity paid",
        body: `₦${naira.toLocaleString()} · ${distro}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title="Electricity" onBack={() => router.back()} />
      <Muted>Distributor</Muted>
      {DISTROS.map((d) => (
        <Pressable
          key={d}
          style={[styles.choice, distro === d && styles.choiceOn]}
          onPress={() => setDistro(d)}
        >
          <Text style={styles.choiceT}>{d}</Text>
        </Pressable>
      ))}
      <View style={styles.seg}>
        {(["Prepaid", "Postpaid"] as const).map((m) => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            style={[styles.segBtn, mode === m && styles.segOn]}
          >
            <Text style={[styles.segText, mode === m && { color: colors.brand }]}>{m}</Text>
          </Pressable>
        ))}
      </View>
      <Field value={meter} onChangeText={setMeter} keyboardType="number-pad" placeholder="Meter" />
      <Text style={styles.hint}>ADA OKAFOR · 14 Admiralty Way</Text>
      <Field
        value={amount}
        onChangeText={setAmount}
        keyboardType="number-pad"
        placeholder="Amount"
      />
      <PrimaryButton
        label={`Pay ₦${naira.toLocaleString()}`}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title="Confirm with PIN"
        subtitle={`Electricity ₦${naira.toLocaleString()}`}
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
  seg: { flexDirection: "row", gap: 6, alignSelf: "flex-start" },
  segBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.brandSoft },
  segText: { color: colors.muted, fontWeight: "700", fontFamily: fonts.textBold },
  hint: { color: colors.up, fontFamily: fonts.textSemi, fontWeight: "600", marginTop: -4 },
});
