import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { ErrorText, ListItem, Muted, Pill, PrimaryButton, Title } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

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
  const [filter, setFilter] = useState("All");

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

  const filtered =
    filter === "All"
      ? items
      : items.filter((i) => i.type.toLowerCase().includes(filter.toLowerCase()));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Title>{t("mobile.history.title")}</Title>
      <Muted>Deposits, payouts, converts, transfers, crypto.</Muted>
      <View style={styles.chips}>
        {["All", "Trade", "Transfer", "Card", "Bill"].map((f) => (
          <Pill key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </View>
      <PrimaryButton label="Refresh" onPress={() => void refresh()} />
      {filtered.map((item) => (
        <ListItem
          key={`${item.type}-${item.id}`}
          icon={
            <View style={styles.ic}>
              <Icon
                name={
                  item.type.toLowerCase().includes("deposit")
                    ? "receive"
                    : item.type.toLowerCase().includes("payout")
                      ? "send"
                      : "swap"
                }
                color={colors.ink}
              />
            </View>
          }
          title={`${item.type} · ${item.status}`}
          subtitle={new Date(item.createdAt).toLocaleString()}
          right={
            <Text style={styles.amount}>
              {item.amountMinor && item.assetCode
                ? `${(Number(item.amountMinor) / 100).toLocaleString()} ${item.assetCode}`
                : "—"}
            </Text>
          }
        />
      ))}
      {filtered.length === 0 ? <Muted>No activity yet</Muted> : null}
      <ErrorText>{error}</ErrorText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shell: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 48 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  ic: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  amount: {
    color: colors.ink,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    fontFamily: fonts.displaySemi,
  },
});
