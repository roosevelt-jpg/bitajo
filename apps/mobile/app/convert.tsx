import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { getUserId, mobileApi } from "@/lib/api";

export default function ConvertScreen() {
  const [amount, setAmount] = useState("10");
  const [pair, setPair] = useState("USDT/NGN");
  const [quote, setQuote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    const userId = getUserId();
    if (!userId) {
      setError("Sign in first");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const fromAmountMinor = String(Math.round(Number(amount) * 1_000_000));
      const q = await mobileApi.createQuote(userId, pair, "sell", fromAmountMinor);
      const accepted = await mobileApi.acceptQuote(userId, q.quote.id);
      setQuote(
        `${accepted.quote.fromAmountMinor} → ${accepted.quote.toAmountMinor} (${accepted.quote.status})`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Convert failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.shell}>
      <Text style={styles.title}>Convert</Text>
      <Text style={styles.muted}>Sell USDT for home fiat (needs KYC L1+).</Text>
      <TextInput
        style={styles.input}
        value={pair}
        onChangeText={setPair}
        placeholder="USDT/NGN or USDT/GHS"
        placeholderTextColor="#7a8a8c"
      />
      <TextInput
        style={styles.input}
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
        placeholder="USDT amount"
        placeholderTextColor="#7a8a8c"
      />
      <Pressable style={styles.btn} onPress={() => void run()} disabled={busy}>
        <Text style={styles.btnText}>{busy ? "…" : "Quote + accept"}</Text>
      </Pressable>
      {quote ? <Text style={styles.ok}>{quote}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, padding: 24, gap: 12 },
  title: { color: "#D2B48C", fontSize: 24, fontWeight: "700", marginTop: 24 },
  muted: { color: "#9bb0b3" },
  input: {
    borderWidth: 1,
    borderColor: "#1f3336",
    borderRadius: 10,
    padding: 14,
    color: "#f2f7f7",
    backgroundColor: "#122628",
  },
  btn: {
    backgroundColor: "#3DDC97",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  btnText: { color: "#0B1C1F", fontWeight: "700" },
  ok: { color: "#3DDC97" },
  error: { color: "#ff8f8f" },
});
