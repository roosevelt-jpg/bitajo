import { useEffect, useMemo, useState } from "react";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Field,
  Muted,
  OkText,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { t } from "@/lib/content";

export default function ConvertScreen() {
  const [amount, setAmount] = useState("10");
  const [mode, setMode] = useState<"crypto" | "fiat">("crypto");
  const [homeFiat, setHomeFiat] = useState("NGN");
  const [foreignFiat, setForeignFiat] = useState("GHS");
  const [crossHold, setCrossHold] = useState(false);
  const [fiatDirection, setFiatDirection] = useState<"home_to_foreign" | "foreign_to_home">(
    "home_to_foreign",
  );
  const [pin, setPin] = useState("");
  const [quote, setQuote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

  async function run() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const scale = mode === "crypto" ? 1_000_000 : 100;
      const fromAmountMinor = String(Math.round(Number(amount) * scale));
      const q = await mobileApi.createQuote({
        userId,
        pair,
        side: "sell",
        fromAmountMinor,
      });
      const accepted = await mobileApi.acceptQuote(userId, q.id, {
        pin: q.requiresPin ? pin : undefined,
      });
      setQuote(
        `${accepted.fromAmountMinor} ${accepted.fromAsset ?? ""} → ${accepted.toAmountMinor} ${accepted.toAsset ?? ""} (${accepted.status})`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Convert failed");
    } finally {
      setBusy(false);
    }
  }

  return (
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
      {mode === "fiat" ? (
        <Field
          keyboardType="number-pad"
          value={pin}
          onChangeText={setPin}
          placeholder="Transaction PIN"
          secureTextEntry
        />
      ) : null}
      <Muted>Pair: {pair}</Muted>
      <PrimaryButton
        label="Quote + accept"
        busy={busy}
        onPress={() => void run()}
      />
      <OkText>{quote}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
