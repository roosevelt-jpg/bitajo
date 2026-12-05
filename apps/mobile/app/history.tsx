import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { getUserId, mobileApi } from "@/lib/api";

export default function HistoryScreen() {
  const [items, setItems] = useState<
    Array<{ id: string; type: string; status: string; amountMinor?: string; assetCode?: string; createdAt: string }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) {
      setError("Sign in first");
      return;
    }
    try {
      const res = await mobileApi.history(userId);
      setItems(res.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "History failed");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <ScrollView contentContainerStyle={styles.shell}>
      <Text style={styles.title}>History</Text>
      <Text style={styles.muted}>Deposits, payouts, converts, and related activity.</Text>
      <Pressable style={styles.btn} onPress={() => void refresh()}>
        <Text style={styles.btnText}>Refresh</Text>
      </Pressable>
      {items.map((item) => (
        <View key={`${item.type}-${item.id}`} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>
              {item.type} · {item.status}
            </Text>
            <Text style={styles.muted}>
              {new Date(item.createdAt).toLocaleString()}
            </Text>
          </View>
          <Text style={styles.amount}>
            {item.amountMinor && item.assetCode
              ? `${(Number(item.amountMinor) / 100).toLocaleString()} ${item.assetCode}`
              : "—"}
          </Text>
        </View>
      ))}
      {items.length === 0 ? <Text style={styles.muted}>No activity yet</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shell: { padding: 24, gap: 10, paddingBottom: 48 },
  title: { color: "#D2B48C", fontSize: 24, fontWeight: "700", marginTop: 24 },
  muted: { color: "#9bb0b3" },
  btn: {
    backgroundColor: "#3DDC97",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    alignSelf: "flex-start",
  },
  btnText: { color: "#0B1C1F", fontWeight: "700" },
  row: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#1f3336",
  },
  rowTitle: { color: "#f2f7f7", fontWeight: "600" },
  amount: { color: "#D2B48C", fontWeight: "600" },
  error: { color: "#ff8f8f" },
});
