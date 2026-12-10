import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { PinConfirmSheet } from "@/lib/pin";
import { Field, Header, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const NETWORKS = [
  { id: "mtn", name: "MTN", bg: "#ffcc00", fg: "#000" },
  { id: "airtel", name: "Airtel", bg: "#e40000", fg: "#fff" },
  { id: "glo", name: "Glo", bg: "#1d9e3e", fg: "#fff" },
  { id: "9mobile", name: "9mobile", bg: "#006b3f", fg: "#fff" },
] as const;

const AMOUNTS = [500, 1000, 2000, 3000, 5000, 10000];

export default function AirtimeScreen() {
  const [network, setNetwork] = useState<(typeof NETWORKS)[number]["id"]>("mtn");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState(2000);
  const [pinOpen, setPinOpen] = useState(false);
  const [balance, setBalance] = useState(0);

  useEffect(() => {
    const userId = getUserId();
    if (!userId) return;
    void mobileApi.balances(userId).then((data) => {
      const ngn = data.balances.find((b) => b.assetCode === "NGN");
      setBalance(ngn?.available ?? 0);
    });
  }, []);

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: t("mobile.bills.airtime.success"),
        body: `₦${amount.toLocaleString()} to ${phone}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title={t("mobile.bills.airtime")} onBack={() => router.back()} />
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
      <View style={styles.amounts}>
        {AMOUNTS.map((a) => (
          <Pressable
            key={a}
            style={[styles.amtBtn, amount === a && styles.amtOn]}
            onPress={() => setAmount(a)}
          >
            <Text style={[styles.amtText, amount === a && { color: colors.onBrand }]}>
              ₦{a.toLocaleString()}
            </Text>
          </Pressable>
        ))}
      </View>
      <Muted>
        {t("mobile.bills.walletBal", {
          balance: `₦${balance.toLocaleString()}`,
        })}
      </Muted>
      <PrimaryButton
        label={t("mobile.bills.airtime.cta", { amount: amount.toLocaleString() })}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={t("mobile.bills.airtime.pinSub", {
          amount: amount.toLocaleString(),
        })}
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
    padding: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  netOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  netName: { fontSize: 12, fontWeight: "700", fontFamily: fonts.textBold, color: colors.ink },
  amounts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  amtBtn: {
    width: "31%",
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  amtOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  amtText: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold },
});
