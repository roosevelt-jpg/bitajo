import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { PinConfirmSheet } from "@/lib/pin";
import { Field, Header, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const PROVIDERS = ["DStv", "GOtv", "Startimes"] as const;
const BUNDLES = [
  { id: "compact", label: "Compact", amount: 15700 },
  { id: "confam", label: "Confam", amount: 9300 },
  { id: "basic", label: "Basic", amount: 4200 },
] as const;

export default function CableTvScreen() {
  const [provider, setProvider] = useState<(typeof PROVIDERS)[number]>("DStv");
  const [smartcard, setSmartcard] = useState("1044123456");
  const [bundle, setBundle] = useState<(typeof BUNDLES)[number]>(BUNDLES[0]);
  const [pinOpen, setPinOpen] = useState(false);

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: "TV paid",
        body: `${provider} ${bundle.label} · ₦${bundle.amount.toLocaleString()}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title="Cable TV" onBack={() => router.back()} />
      <Muted>Provider</Muted>
      {PROVIDERS.map((p) => (
        <Pressable
          key={p}
          style={[styles.choice, provider === p && styles.choiceOn]}
          onPress={() => setProvider(p)}
        >
          <Text style={styles.choiceT}>{p}</Text>
        </Pressable>
      ))}
      <Field
        value={smartcard}
        onChangeText={setSmartcard}
        keyboardType="number-pad"
        placeholder="Smartcard number"
      />
      {BUNDLES.map((b) => (
        <Pressable
          key={b.id}
          style={[styles.choice, bundle.id === b.id && styles.choiceOn]}
          onPress={() => setBundle(b)}
        >
          <Text style={styles.choiceT}>
            {b.label} · ₦{b.amount.toLocaleString()}
          </Text>
        </Pressable>
      ))}
      <PrimaryButton
        label={`Pay ₦${bundle.amount.toLocaleString()}`}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title="Confirm with PIN"
        subtitle={`${provider} ${bundle.label}`}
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
