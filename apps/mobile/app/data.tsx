import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { PinConfirmSheet } from "@/lib/pin";
import { Field, Header, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const NETWORKS = [
  { id: "mtn", name: "MTN", bg: "#ffcc00", fg: "#000" },
  { id: "airtel", name: "Airtel", bg: "#e40000", fg: "#fff" },
  { id: "glo", name: "Glo", bg: "#1d9e3e", fg: "#fff" },
  { id: "9mobile", name: "9mobile", bg: "#006b3f", fg: "#fff" },
] as const;

const PLANS = [
  { id: "1gb", labelKey: "mobile.bills.data.plan.1gb", amount: 1000 },
  { id: "3gb", labelKey: "mobile.bills.data.plan.3gb", amount: 2000 },
  { id: "10gb", labelKey: "mobile.bills.data.plan.10gb", amount: 5000 },
] as const;

export default function DataScreen() {
  const [network, setNetwork] = useState<(typeof NETWORKS)[number]["id"]>("mtn");
  const [phone, setPhone] = useState("0803 123 4567");
  const [plan, setPlan] = useState<(typeof PLANS)[number]>(PLANS[1]);
  const [pinOpen, setPinOpen] = useState(false);
  const planLabel = t(plan.labelKey);

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: t("mobile.bills.data.success"),
        body: `${planLabel} on ${network.toUpperCase()} · ${phone}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title={t("mobile.bills.data")} onBack={() => router.back()} />
      <View style={styles.nets}>
        {NETWORKS.map((n) => (
          <Pressable
            key={n.id}
            style={[styles.net, network === n.id && styles.netOn]}
            onPress={() => setNetwork(n.id)}
          >
            <View style={[styles.badge, { backgroundColor: n.bg }]}>
              <Text style={{ color: n.fg, fontWeight: "800" }}>{n.name[0]}</Text>
            </View>
            <Text style={styles.netName}>{n.name}</Text>
          </Pressable>
        ))}
      </View>
      <Field
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder={t("mobile.bills.phone")}
      />
      {PLANS.map((p) => (
        <Pressable
          key={p.id}
          style={[styles.plan, plan.id === p.id && styles.planOn]}
          onPress={() => setPlan(p)}
        >
          <Text style={styles.planT}>{t(p.labelKey)}</Text>
          <Text style={styles.planA}>₦{p.amount.toLocaleString()}</Text>
        </Pressable>
      ))}
      <Muted>{t("mobile.bills.wallet")}</Muted>
      <PrimaryButton
        label={t("mobile.bills.data.cta", { amount: plan.amount.toLocaleString() })}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={t("mobile.bills.data.pinSub", { plan: planLabel })}
        onCancel={() => setPinOpen(false)}
        onConfirm={confirm}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  nets: { flexDirection: "row", gap: 8 },
  net: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  netOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  badge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  netName: { fontSize: 11, fontWeight: "700", fontFamily: fonts.textBold, color: colors.ink },
  plan: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  planOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  planT: { color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600" },
  planA: { color: colors.ink, fontFamily: fonts.textBold, fontWeight: "700" },
});
