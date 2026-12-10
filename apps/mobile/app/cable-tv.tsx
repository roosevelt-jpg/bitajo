import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { PinConfirmSheet } from "@/lib/pin";
import { Field, Header, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const PROVIDERS = ["DStv", "GOtv", "Startimes"] as const;
const BUNDLES = [
  { id: "compact", labelKey: "mobile.bills.cable.compact", amount: 15700 },
  { id: "confam", labelKey: "mobile.bills.cable.confam", amount: 9300 },
  { id: "basic", labelKey: "mobile.bills.cable.basic", amount: 4200 },
] as const;

export default function CableTvScreen() {
  const [provider, setProvider] = useState<(typeof PROVIDERS)[number]>("DStv");
  const [smartcard, setSmartcard] = useState("1044123456");
  const [bundle, setBundle] = useState<(typeof BUNDLES)[number]>(BUNDLES[0]);
  const [pinOpen, setPinOpen] = useState(false);
  const bundleLabel = t(bundle.labelKey);

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: t("mobile.bills.cable.success"),
        body: `${provider} ${bundleLabel} · ₦${bundle.amount.toLocaleString()}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title={t("mobile.bills.cable")} onBack={() => router.back()} />
      <Muted>{t("mobile.bills.cable.provider")}</Muted>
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
        placeholder={t("mobile.bills.cable.smartcard")}
      />
      {BUNDLES.map((b) => (
        <Pressable
          key={b.id}
          style={[styles.choice, bundle.id === b.id && styles.choiceOn]}
          onPress={() => setBundle(b)}
        >
          <Text style={styles.choiceT}>
            {t("mobile.bills.cable.bundlePrice", {
              name: t(b.labelKey),
              amount: b.amount.toLocaleString(),
            })}
          </Text>
        </Pressable>
      ))}
      <PrimaryButton
        label={t("mobile.bills.payCta", { amount: bundle.amount.toLocaleString() })}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={`${provider} ${bundleLabel}`}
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
