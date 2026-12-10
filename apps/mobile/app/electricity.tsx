import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { PinConfirmSheet } from "@/lib/pin";
import { Field, Header, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const DISTROS = [
  { id: "ikedc", key: "mobile.bills.electricity.ikedc" },
  { id: "eko", key: "mobile.bills.electricity.eko" },
  { id: "aedc", key: "mobile.bills.electricity.aedc" },
] as const;

export default function ElectricityScreen() {
  const [distro, setDistro] = useState<(typeof DISTROS)[number]>(DISTROS[0]);
  const [mode, setMode] = useState<"Prepaid" | "Postpaid">("Prepaid");
  const [meter, setMeter] = useState("45071234589");
  const [amount, setAmount] = useState("10000");
  const [pinOpen, setPinOpen] = useState(false);
  const naira = Number(amount.replace(/,/g, "")) || 0;
  const distroLabel = t(distro.key);

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: t("mobile.bills.electricity.success"),
        body: `₦${naira.toLocaleString()} · ${distroLabel}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title={t("mobile.bills.electricity")} onBack={() => router.back()} />
      <Muted>{t("mobile.bills.electricity.distributor")}</Muted>
      {DISTROS.map((d) => (
        <Pressable
          key={d.id}
          style={[styles.choice, distro.id === d.id && styles.choiceOn]}
          onPress={() => setDistro(d)}
        >
          <Text style={styles.choiceT}>{t(d.key)}</Text>
        </Pressable>
      ))}
      <View style={styles.seg}>
        {(
          [
            { id: "Prepaid" as const, key: "mobile.bills.electricity.prepaid" },
            { id: "Postpaid" as const, key: "mobile.bills.electricity.postpaid" },
          ] as const
        ).map((m) => (
          <Pressable
            key={m.id}
            onPress={() => setMode(m.id)}
            style={[styles.segBtn, mode === m.id && styles.segOn]}
          >
            <Text style={[styles.segText, mode === m.id && { color: colors.brand }]}>
              {t(m.key)}
            </Text>
          </Pressable>
        ))}
      </View>
      <Field
        value={meter}
        onChangeText={setMeter}
        keyboardType="number-pad"
        placeholder={t("mobile.bills.electricity.meter")}
      />
      <Text style={styles.hint}>{t("mobile.bills.electricity.hint")}</Text>
      <Field
        value={amount}
        onChangeText={setAmount}
        keyboardType="number-pad"
        placeholder={t("mobile.bills.amount")}
      />
      <PrimaryButton
        label={t("mobile.bills.payCta", { amount: naira.toLocaleString() })}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={t("mobile.bills.electricity.pinSub", {
          amount: naira.toLocaleString(),
        })}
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
