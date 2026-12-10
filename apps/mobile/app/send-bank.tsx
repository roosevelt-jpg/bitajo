import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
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

const BANKS = [
  { name: "Access Bank", code: "044" },
  { name: "GTBank", code: "058" },
  { name: "Zenith", code: "057" },
  { name: "Kuda", code: "090267" },
  { name: "Opay", code: "100004" },
  { name: "Moniepoint", code: "50515" },
] as const;

export default function SendBankScreen() {
  const [bank, setBank] = useState<(typeof BANKS)[number]>(BANKS[0]);
  const [account, setAccount] = useState("");
  const [amount, setAmount] = useState("");
  const [narration, setNarration] = useState("");
  const [save, setSave] = useState(true);
  const [pinOpen, setPinOpen] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolved, setResolved] = useState<string | null>(null);
  const [balance, setBalance] = useState(0);
  const naira = Number(amount.replace(/,/g, "")) || 0;
  const fee = 50;

  useEffect(() => {
    const userId = getUserId();
    if (!userId) return;
    void mobileApi.balances(userId).then((data) => {
      const ngn = data.balances.find((b) => b.assetCode === "NGN");
      setBalance(ngn?.available ?? 0);
    });
  }, []);

  const enquire = useCallback(async () => {
    const userId = getUserId();
    if (!userId || account.length < 10) {
      setResolved(null);
      setResolving(false);
      return;
    }
    setResolving(true);
    setResolved(null);
    try {
      const res = await mobileApi.nameEnquiry({
        userId,
        bankCode: bank.code,
        accountNumber: account.trim(),
      });
      setResolved(res.accountName);
    } catch {
      setResolved(null);
    } finally {
      setResolving(false);
    }
  }, [account, bank.code]);

  useEffect(() => {
    const id = setTimeout(() => {
      void enquire();
    }, 400);
    return () => clearTimeout(id);
  }, [enquire]);

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: t("mobile.send.bank.successTitle"),
        body: t("mobile.send.bank.successBody", {
          amount: naira.toLocaleString(),
          bank: bank.name,
        }),
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title={t("mobile.send.bank.title")} onBack={() => router.back()} />
      <Muted>{t("mobile.send.bank.bank")}</Muted>
      <View style={styles.banks}>
        {BANKS.map((b) => (
          <Pressable
            key={b.code}
            style={[styles.bank, bank.code === b.code && styles.bankOn]}
            onPress={() => setBank(b)}
          >
            <Text style={[styles.bankT, bank.code === b.code && { color: colors.brand }]}>
              {b.name}
            </Text>
          </Pressable>
        ))}
      </View>
      <Field
        value={account}
        onChangeText={setAccount}
        keyboardType="number-pad"
        placeholder={t("mobile.send.bank.account")}
      />
      {resolving ? (
        <Text style={styles.resolving}>{t("mobile.send.bank.resolving")}</Text>
      ) : null}
      {resolved ? <Text style={styles.hint}>{resolved}</Text> : null}
      <Field
        value={amount}
        onChangeText={setAmount}
        keyboardType="number-pad"
        placeholder={t("mobile.send.bank.amount")}
      />
      <Muted>
        {t("mobile.send.bank.balanceFee", {
          balance: `₦${balance.toLocaleString()}`,
          fee: `₦${fee}`,
        })}
      </Muted>
      <Field
        value={narration}
        onChangeText={setNarration}
        placeholder={t("mobile.send.bank.narration")}
      />
      <Pressable style={styles.check} onPress={() => setSave((v) => !v)}>
        <View style={[styles.box, save && styles.boxOn]} />
        <Muted>{t("mobile.send.bank.save")}</Muted>
      </Pressable>
      <Panel soft>
        <Row label={t("mobile.send.bank.youSend")} value={`₦${naira.toLocaleString()}`} />
        <Row
          label={t("mobile.send.bank.arrives")}
          value={t("mobile.send.bank.arrivesValue")}
        />
      </Panel>
      <PrimaryButton
        label={t("mobile.send.bank.cta", { amount: naira.toLocaleString() })}
        disabled={!resolved || naira <= 0 || resolving}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={t("mobile.send.bank.pinSub", {
          amount: naira.toLocaleString(),
          bank: bank.name,
        })}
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
  resolving: { color: colors.muted, fontFamily: fonts.text, marginTop: -4 },
  check: { flexDirection: "row", alignItems: "center", gap: 10 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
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
