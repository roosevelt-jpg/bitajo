import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { getUserId, mobileApi } from "@/lib/api";

export default function DepositScreen() {
  const [amount, setAmount] = useState("1000");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function simulate() {
    const userId = getUserId();
    if (!userId) {
      setError("Sign in first");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const minor = String(Math.round(Number(amount) * 100));
      const res = await mobileApi.simulateDeposit(
        userId,
        minor,
        `mobile-${Date.now()}`,
      );
      setMessage(`Credited · ${res.deposit.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deposit failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.shell}>
      <Text style={styles.title}>Add money</Text>
      <Text style={styles.muted}>Simulate home-fiat VA credit (mock rail).</Text>
      <TextInput
        style={styles.input}
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
        placeholder="Amount"
        placeholderTextColor="#7a8a8c"
      />
      <Pressable style={styles.btn} onPress={() => void simulate()} disabled={busy}>
        <Text style={styles.btnText}>{busy ? "…" : "Simulate deposit"}</Text>
      </Pressable>
      {message ? <Text style={styles.ok}>{message}</Text> : null}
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
