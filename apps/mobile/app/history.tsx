import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { ErrorText, Muted, PrimaryButton, Title } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

export default function HistoryScreen() {
  const [items, setItems] = useState<
    Array<{
      id: string;
      type: string;
      status: string;
      amountMinor?: string;
      assetCode?: string;
      createdAt: string;
    }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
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
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Title>History</Title>
      <Muted>Deposits, payouts, converts, transfers, crypto.</Muted>
      <PrimaryButton label="Refresh" onPress={() => void refresh()} />
      {items.map((item) => (
        <View key={`${item.type}-${item.id}`} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>
              {item.type} · {item.status}
            </Text>
            <Text style={styles.muted}>{new Date(item.createdAt).toLocaleString()}</Text>
          </View>
          <Text style={styles.amount}>
            {item.amountMinor && item.assetCode
              ? `${(Number(item.amountMinor) / 100).toLocaleString()} ${item.assetCode}`
              : "—"}
          </Text>
        </View>
      ))}
      {items.length === 0 ? <Muted>No activity yet</Muted> : null}
      <ErrorText>{error}</ErrorText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shell: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 48 },
  row: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowTitle: { color: colors.text, fontWeight: "600" },
  muted: { color: colors.muted },
  amount: { color: colors.sand, fontWeight: "600" },
});
