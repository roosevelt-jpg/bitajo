import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { getUserId, mobileApi } from "@/lib/api";

export default function WithdrawScreen() {
  const [bankCode, setBankCode] = useState("058");
  const [accountNumber, setAccountNumber] = useState("");
  const [amount, setAmount] = useState("100");
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState<string | null>(null);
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
      setError(err instanceof Error ? err.message : "Withdraw failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.shell}>
      <Text style={styles.title}>Withdraw</Text>
      <Text style={styles.muted}>Local bank payout — PIN + KYC L1 required.</Text>
      <TextInput
        style={styles.input}
        value={bankCode}
        onChangeText={setBankCode}
        placeholder="Bank code"
        placeholderTextColor="#7a8a8c"
      />
      <TextInput
        style={styles.input}
        value={accountNumber}
        onChangeText={setAccountNumber}
        placeholder="Account number"
        placeholderTextColor="#7a8a8c"
      />
      <TextInput
        style={styles.input}
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
        placeholder="Amount"
        placeholderTextColor="#7a8a8c"
      />
      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        secureTextEntry
        maxLength={6}
        value={pin}
        onChangeText={setPin}
        placeholder="Transaction PIN"
        placeholderTextColor="#7a8a8c"
      />
      <Pressable
        style={styles.btn}
        onPress={() => void run()}
        disabled={busy || pin.length !== 6}
      >
        <Text style={styles.btnText}>{busy ? "…" : "Withdraw"}</Text>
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
