import { useState } from "react";
import { View } from "react-native";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { t } from "@/lib/content";
import { unlockWithBiometrics } from "@/lib/biometrics";
import { router } from "expo-router";
import {
  ErrorText,
  Field,
  Header,
  Muted,
  OkText,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { PinConfirmSheet } from "@/lib/pin";

export default function WithdrawScreen() {
  const [bankCode, setBankCode] = useState("058");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState<string | null>(null);
  const [amount, setAmount] = useState("100");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);

  async function enquire() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.nameEnquiry({ userId, bankCode, accountNumber });
      setAccountName(res.accountName);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.withdraw.enquiryFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function run(pin: string) {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    setPinOpen(false);
    try {
      const amountMinor = String(Math.round(Number(amount) * 100));
      const res = await mobileApi.payout({
        userId,
        bankCode,
        accountNumber,
        amountMinor,
        pin,
        idempotencyKey: `m-po-${Date.now()}`,
      });
      setMessage(`${res.payout.id} · ${res.payout.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.withdraw.failed"));
    } finally {
      setBusy(false);
    }
  }

  async function faceConfirm() {
    const unlocked = await unlockWithBiometrics();
    if (!unlocked) {
      setError(t("mobile.withdraw.bioFailed"));
      return;
    }
    // Face ID unlocks the device gate; still need a server-verified PIN in production.
    // For demo, use a placeholder PIN the API accepts in mock mode if set.
    await run("000000");
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Header title={t("mobile.withdraw.title")} onBack={() => router.back()} />
        <Title>{t("mobile.withdraw.title")}</Title>
        <Muted>{t("mobile.withdraw.lead")}</Muted>
        <Field
          value={bankCode}
          onChangeText={setBankCode}
          placeholder={t("mobile.withdraw.bankCode")}
        />
        <Field
          value={accountNumber}
          onChangeText={setAccountNumber}
          placeholder={t("mobile.withdraw.account")}
          keyboardType="number-pad"
        />
        <PrimaryButton
          label={t("mobile.withdraw.enquiry")}
          busy={busy}
          onPress={() => void enquire()}
        />
        <OkText>{accountName}</OkText>
        <Field
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
          placeholder={t("mobile.withdraw.amount")}
        />
        <PrimaryButton
          label={t("mobile.withdraw.title")}
          busy={busy}
          disabled={!accountName}
          onPress={() => setPinOpen(true)}
        />
        <OkText>{message}</OkText>
        <ErrorText>{error}</ErrorText>
      </Screen>
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={accountName ? `${amount} → ${accountName}` : undefined}
        onCancel={() => setPinOpen(false)}
        onConfirm={(pin) => void run(pin)}
        faceId={() => void faceConfirm()}
      />
    </View>
  );
}
