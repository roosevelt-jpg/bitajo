import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { getUserId, mobileApi } from "@/lib/api";

export default function BillsScreen() {
  const [catalog, setCatalog] = useState<
    Array<{ billerId: string; name: string; category: string }>
  >([]);
  const [billerId, setBillerId] = useState("");
  const [accountRef, setAccountRef] = useState("");
  const [amount, setAmount] = useState("1000");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) {
      setError("Sign in first");
      return;
    }
    try {
      const res = await mobileApi.billsCatalog(userId);
      setCatalog(res.billers);
      if (!billerId && res.billers[0]) setBillerId(res.billers[0].billerId);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Catalog failed");
    }
  }, [billerId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function pay() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const amountMinor = String(Math.round(Number(amount) * 100));
      const res = await mobileApi.payBill({
        userId,
        billerId,
        customerRef: accountRef,
        amountMinor,
        idempotencyKey: `m-bill-${Date.now()}`,
      });
      setMessage(`${res.payment.id} · ${res.payment.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.shell}>
      <Text style={styles.title}>Bills</Text>
      <Text style={styles.muted}>Pay NG/GH utilities (mock billers by default).</Text>
      {catalog.slice(0, 6).map((b) => (
        <Pressable key={b.billerId} onPress={() => setBillerId(b.billerId)}>
          <Text style={billerId === b.billerId ? styles.selected : styles.row}>
            {b.name} · {b.category}
          </Text>
        </Pressable>
      ))}
      <TextInput
        style={styles.input}
        value={accountRef}
        onChangeText={setAccountRef}
        placeholder="Account / meter ref"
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
      <Pressable
        style={styles.btn}
        onPress={() => void pay()}
        disabled={busy || !billerId || !accountRef}
      >
        <Text style={styles.btnText}>{busy ? "…" : "Pay bill"}</Text>
      </Pressable>
      {message ? <Text style={styles.ok}>{message}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, padding: 24, gap: 10 },
  title: { color: "#D2B48C", fontSize: 24, fontWeight: "700", marginTop: 24 },
  muted: { color: "#9bb0b3", marginBottom: 4 },
  row: { color: "#f2f7f7", paddingVertical: 6 },
  selected: { color: "#3DDC97", fontWeight: "700", paddingVertical: 6 },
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
