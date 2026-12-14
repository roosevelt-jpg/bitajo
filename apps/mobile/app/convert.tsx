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
  const [cryptoAsset, setCryptoAsset] = useState<"BTC" | "ETH" | "USDT" | "USDC">("USDT");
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
    if (mode === "crypto") return `${cryptoAsset}/${homeFiat}`;
    if (fiatDirection === "home_to_foreign") return `${homeFiat}/${foreignFiat}`;
    return `${foreignFiat}/${homeFiat}`;
  }, [mode, homeFiat, foreignFiat, fiatDirection, cryptoAsset]);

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
      setError(err instanceof Error ? err.message : t("mobile.convert.crossFailed"));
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
      const scale =
        mode === "crypto"
          ? cryptoAsset === "BTC" || cryptoAsset === "ETH"
            ? 100_000_000
            : 1_000_000
          : 100;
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
          title: t("mobile.convert.success"),
          body: summary,
          receipt: `/receipt/BTJ-${Date.now()}`,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.convert.failed"));
    } finally {
      setBusy(false);
    }
  }

  async function faceConfirm() {
    const unlocked = await unlockWithBiometrics();
    if (!unlocked) {
      setError(t("mobile.convert.bioFailed"));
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
            ? t("mobile.convert.cryptoLead", { fiat: homeFiat })
            : t("mobile.convert.fiatLead", {
                pair: pair.replace("/", " → "),
              })}
        </Muted>
        {!crossHold ? (
          <PrimaryButton
            label={t("mobile.convert.enableCross", { fiat: foreignFiat })}
            busy={busy}
            onPress={() => void enableCrossHold()}
          />
        ) : (
          <PrimaryButton
            label={
              mode === "crypto"
                ? t("mobile.convert.switchFiat", {
                    home: homeFiat,
                    foreign: foreignFiat,
                  })
                : t("mobile.convert.switchCrypto")
            }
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
            placeholder={t("mobile.convert.directionPh")}
          />
        ) : (
          <Field
            value={cryptoAsset}
            onChangeText={(v) => {
              const next = v.trim().toUpperCase();
              if (next === "BTC" || next === "ETH" || next === "USDT" || next === "USDC") {
                setCryptoAsset(next);
              }
            }}
            placeholder="BTC | ETH | USDT | USDC"
          />
        )}
        <Field
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
          placeholder={
            mode === "crypto"
              ? t("mobile.convert.usdtAmount")
              : t("mobile.convert.fiatAmount")
          }
        />
        <Muted>{t("mobile.convert.pair", { pair })}</Muted>
        <PrimaryButton
          label={t("mobile.convert.cta")}
          busy={busy}
          onPress={() => void run()}
        />
        <OkText>{quote}</OkText>
        <ErrorText>{error}</ErrorText>
      </Screen>
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={t("mobile.convert.pinSub", { amount, pair })}
        onCancel={() => setPinOpen(false)}
        onConfirm={(pin) => void run(pin)}
        faceId={() => void faceConfirm()}
      />
    </View>
  );
}
