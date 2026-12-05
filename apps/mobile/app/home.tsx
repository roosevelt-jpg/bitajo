import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { getUserId, mobileApi } from "@/lib/api";
// deposit / convert / withdraw screens linked below

export default function HomeScreen() {
  const [balances, setBalances] = useState<
    Array<{ assetCode: string; available: number }>
  >([]);
  const [homeFiat, setHomeFiat] = useState("NGN");
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const id = getUserId();
    if (!id) {
      router.replace("/");
      return;
    }
    try {
      const data = await mobileApi.balances(id);
      setBalances(data.balances);
      setHomeFiat(data.homeFiat);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const primary = balances.find((b) => b.assetCode === homeFiat) ?? balances[0];

  return (
    <View style={styles.shell}>
      <Text style={styles.brand}>Bitajo</Text>
      <Text style={styles.label}>Available</Text>
      <Text style={styles.balance}>
        {primary
          ? `${primary.available.toLocaleString(undefined, {
              minimumFractionDigits: 2,
            })} ${primary.assetCode}`
          : "—"}
      </Text>
      {balances.map((b) => (
        <View key={b.assetCode} style={styles.row}>
          <Text style={styles.rowText}>{b.assetCode}</Text>
          <Text style={styles.rowText}>
            {b.available.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </Text>
        </View>
      ))}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={styles.btn} onPress={() => void refresh()}>
        <Text style={styles.btnText}>Refresh</Text>
      </Pressable>
      <View style={styles.rowNav}>
        <Pressable onPress={() => router.push("/deposit")}>
          <Text style={styles.link}>Deposit</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/convert")}>
          <Text style={styles.link}>Convert</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/withdraw")}>
          <Text style={styles.link}>Withdraw</Text>
        </Pressable>
      </View>
      <View style={styles.rowNav}>
        <Pressable onPress={() => router.push("/cards")}>
          <Text style={styles.link}>Cards</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/bills")}>
          <Text style={styles.link}>Bills</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/history")}>
          <Text style={styles.link}>History</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, padding: 24, gap: 10 },
  brand: { color: "#D2B48C", fontSize: 28, fontWeight: "700", marginTop: 24 },
  label: { color: "#9bb0b3" },
  balance: { color: "#f2f7f7", fontSize: 34, fontWeight: "700", marginBottom: 12 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#1f3336",
  },
  rowText: { color: "#f2f7f7" },
  btn: {
    marginTop: 16,
    backgroundColor: "#3DDC97",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  btnText: { color: "#0B1C1F", fontWeight: "700" },
  error: { color: "#ff8f8f" },
  rowNav: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  link: { color: "#3DDC97", fontWeight: "600" },
});
