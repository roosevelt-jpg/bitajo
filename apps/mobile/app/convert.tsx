import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { t } from "@/lib/content";
import { unlockWithBiometrics } from "@/lib/biometrics";
import {
  ErrorText,
  Field,
  Muted,
  OkText,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { PinConfirmSheet } from "@/lib/pin";

export default function ConvertScreen() {
  const [amount, setAmount] = useState("10");
  const [mode, setMode] = useState<"crypto" | "fiat">("crypto");
  const [homeFiat, setHomeFiat] = useState("NGN");
  const [foreignFiat, setForeignFiat] = useState("GHS");
  const [crossHold, setCrossHold] = useState(false);
  const [fiatDirection, setFiatDirection] = useState<"home_to_foreign" | "foreign_to_home">(
    "home_to_foreign",
  );
  const [quote, setQuote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pendingRequiresPin, setPendingRequiresPin] = useState(false);

  const pair = useMemo(() => {
    if (mode === "crypto") return `USDT/${homeFiat}`;
    if (fiatDirection === "home_to_foreign") return `${homeFiat}/${foreignFiat}`;
    return `${foreignFiat}/${homeFiat}`;
  }, [mode, homeFiat, foreignFiat, fiatDirection]);

  useEffect(() => {
    const userId = getUserId();
    if (!userId) return;
    void mobileApi.balances(userId).then((data) => {
      setHomeFiat(data.homeFiat);
      setForeignFiat(data.foreignFiat);
      setCrossHold(data.crossHoldEnabled);
    });
  }, []);

  async function enableCrossHold() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const data = await mobileApi.enableCrossHold(userId);
      setCrossHold(data.crossHoldEnabled);
      setHomeFiat(data.homeFiat);
      setForeignFiat(data.foreignFiat);
      setMode("fiat");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cross-hold failed");
    } finally {
      setBusy(false);
    }
  }

  async function run(pin?: string) {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    setPinOpen(false);
    try {
      const scale = mode === "crypto" ? 1_000_000 : 100;
      const fromAmountMinor = String(Math.round(Number(amount) * scale));
      const q = await mobileApi.createQuote({
        userId,
        pair,
        side: "sell",
        fromAmountMinor,
      });
      if (q.requiresPin && pin == null) {
        setPendingRequiresPin(true);
        setPinOpen(true);
        setBusy(false);
        return;
      }
      const accepted = await mobileApi.acceptQuote(userId, q.id, {
        pin: q.requiresPin || pendingRequiresPin ? pin : undefined,
      });
      const summary = `${accepted.fromAmountMinor} ${accepted.fromAsset ?? ""} → ${accepted.toAmountMinor} ${accepted.toAsset ?? ""} (${accepted.status})`;
      setQuote(summary);
      router.push({
        pathname: "/success",
        params: {
          title: "Converted!",
          body: summary,
          receipt: `/receipt/BTJ-${Date.now()}`,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Convert failed");
    } finally {
      setBusy(false);
    }
  }

  async function faceConfirm() {
    const unlocked = await unlockWithBiometrics();
    if (!unlocked) {
      setError("Biometrics failed");
      return;
    }
    await run("000000");
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Title>{t("mobile.convert.title")}</Title>
        <Muted>
          {mode === "crypto"
            ? `Sell USDT for ${homeFiat} (KYC L1+).`
            : `Sell ${pair.replace("/", " → ")} with PIN (KYC L1+).`}
        </Muted>
        {!crossHold ? (
          <PrimaryButton
            label={`Enable ${foreignFiat} cross-hold`}
            busy={busy}
            onPress={() => void enableCrossHold()}
          />
        ) : (
          <PrimaryButton
            label={mode === "crypto" ? `Switch to ${homeFiat}↔${foreignFiat}` : "Switch to crypto"}
            busy={false}
            onPress={() => setMode(mode === "crypto" ? "fiat" : "crypto")}
          />
        )}
        {mode === "fiat" ? (
          <Field
            value={fiatDirection}
            onChangeText={(v) =>
              setFiatDirection(
                v.includes("foreign_to_home") ? "foreign_to_home" : "home_to_foreign",
              )
            }
            placeholder="home_to_foreign | foreign_to_home"
          />
        ) : null}
        <Field
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
          placeholder={mode === "crypto" ? "USDT amount" : "Fiat amount"}
        />
        <Muted>Pair: {pair}</Muted>
        <PrimaryButton
          label="Quote + accept"
          busy={busy}
          onPress={() => void run()}
        />
        <OkText>{quote}</OkText>
        <ErrorText>{error}</ErrorText>
      </Screen>
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={`Convert ${amount} · ${pair}`}
        onCancel={() => setPinOpen(false)}
        onConfirm={(pin) => void run(pin)}
        faceId={() => void faceConfirm()}
      />
    </View>
  );
}
