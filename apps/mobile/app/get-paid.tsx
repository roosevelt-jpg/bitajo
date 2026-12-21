import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Header,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function GetPaidScreen() {
  const [currency, setCurrency] = useState("EUR");
  const [amount, setAmount] = useState("1000");
  const [homeFiat, setHomeFiat] = useState("GHS");
  const [usdDue, setUsdDue] = useState<string | null>(null);
  const [localDue, setLocalDue] = useState<string | null>(null);
  const [usdAccount, setUsdAccount] = useState<string | null>(null);
  const [convertAmount, setConvertAmount] = useState("");
  const [pin, setPin] = useState("");
  const [quoteId, setQuoteId] = useState<string | null>(null);
  const [quoteLocal, setQuoteLocal] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const userId = getUserId();
    if (!userId) {
      router.replace("/login");
      return;
    }
    void mobileApi.balances(userId).then((data) => {
      if (data.homeFiat) setHomeFiat(data.homeFiat);
    }).catch(() => undefined);
  }, []);

  async function quoteInvoice() {
    setError(null);
    try {
      const table = await mobileApi.fxRates();
      const invoice = Number(amount);
      const invoiceRate = table.rates[currency.toUpperCase()];
      const homeRate = table.rates[homeFiat];
      if (!invoiceRate || !homeRate || !(invoice > 0)) {
        setUsdDue(null);
        setLocalDue(null);
        setError("That currency is unavailable right now.");
        return;
      }
      setUsdDue(`${(invoice / invoiceRate).toFixed(2)} USD`);
      setLocalDue(`${((invoice / invoiceRate) * homeRate).toFixed(2)} ${homeFiat}`);
    } catch {
      setError("Live rates are unavailable right now.");
    }
  }

  async function showUsd() {
    const userId = getUserId();
    if (!userId) return;
    setError(null);
    try {
      const account = await mobileApi.ensureUsdAccount(userId);
      setUsdAccount(`${account.accountName} · ${account.accountNumber} · ${account.routingNumber}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "USD receive details are unavailable right now.");
    }
  }

  async function lockConvert() {
    const userId = getUserId();
    if (!userId) return;
    setError(null);
    setMessage(null);
    try {
      const fromAmountMinor = BigInt(Math.round(Number(convertAmount) * 100)).toString();
      const quote = await mobileApi.createQuote({
        userId,
        pair: `USD/${homeFiat}`,
        side: "sell",
        fromAmountMinor,
      });
      setQuoteId(quote.id);
      const scale = homeFiat === "NGN" || homeFiat === "GHS" ? 100 : 1;
      setQuoteLocal(`${(Number(quote.toAmountMinor) / scale).toFixed(2)} ${homeFiat}`);
    } catch (err) {
      setQuoteId(null);
      setError(err instanceof Error ? err.message : "Could not lock a quote");
    }
  }

  async function acceptConvert() {
    const userId = getUserId();
    if (!userId || !quoteId) return;
    setError(null);
    try {
      await mobileApi.acceptQuote(userId, quoteId, { pin });
      setMessage(`Converted to ${homeFiat}. Withdraw it to your local bank.`);
      setQuoteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Convert failed");
    }
  }

  const field = {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 12,
    color: colors.ink,
  } as const;

  return (
    <Screen>
      <Header title="Get paid" onBack={() => router.back()} />
      <Panel style={{ gap: spacing.md }}>
        <Muted>
          Invoice in the client currency, collect dollars, convert to {homeFiat}, then withdraw to your local bank.
        </Muted>
        <Text style={{ fontFamily: fonts.textMed, color: colors.ink }}>Client currency</Text>
        <TextInput
          value={currency}
          autoCapitalize="characters"
          maxLength={3}
          onChangeText={(value) => setCurrency(value.toUpperCase())}
          style={field}
        />
        <Text style={{ fontFamily: fonts.textMed, color: colors.ink }}>Amount</Text>
        <TextInput value={amount} keyboardType="decimal-pad" onChangeText={setAmount} style={field} />
        <PrimaryButton label="Show live value" onPress={() => void quoteInvoice()} />
        {usdDue ? <Text style={{ color: colors.ink }}>Collect {usdDue}</Text> : null}
        {localDue ? <Text style={{ color: colors.ink }}>Local value {localDue}</Text> : null}
        <PrimaryButton label="Show USD receive details" onPress={() => void showUsd()} />
        {usdAccount ? <Muted>{usdAccount}</Muted> : null}
      </Panel>
      <Panel style={{ gap: spacing.md, marginTop: spacing.md }}>
        <Text style={{ fontFamily: fonts.textMed, color: colors.ink }}>Convert USD to {homeFiat}</Text>
        <TextInput
          value={convertAmount}
          keyboardType="decimal-pad"
          placeholder="USD amount"
          placeholderTextColor={colors.muted}
          onChangeText={setConvertAmount}
          style={field}
        />
        <TextInput
          value={pin}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="PIN"
          placeholderTextColor={colors.muted}
          onChangeText={(value) => setPin(value.replace(/\D/g, "").slice(0, 6))}
          style={field}
        />
        <PrimaryButton label="Lock quote" onPress={() => void lockConvert()} />
        {quoteLocal ? <Text style={{ color: colors.ink }}>You receive {quoteLocal}</Text> : null}
        <PrimaryButton label="Convert" onPress={() => void acceptConvert()} />
        {message ? <OkText>{message}</OkText> : null}
        {error ? <ErrorText>{error}</ErrorText> : null}
      </Panel>
      <View style={{ gap: 10, marginTop: spacing.md }}>
        <Pressable onPress={() => router.push("/withdraw")}>
          <Text style={{ color: colors.brand, fontFamily: fonts.textMed }}>Withdraw to bank</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
