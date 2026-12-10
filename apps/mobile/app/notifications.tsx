import { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { Icon, type IconName } from "@/lib/Icon";
import { EmptyState, ErrorText, Header, ListItem, Pill, SkeletonList } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

const FILTERS = [
  { id: "All", key: "mobile.notifications.filter.all" },
  { id: "Transactions", key: "mobile.notifications.filter.tx" },
  { id: "Security", key: "mobile.notifications.filter.security" },
  { id: "Offers", key: "mobile.notifications.filter.offers" },
] as const;

type Row = {
  id: string;
  icon: IconName;
  title: string;
  subtitle: string;
  filter: string;
  href: string;
};

export default function NotificationsScreen() {
  const [filter, setFilter] = useState("All");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    setLoading(true);
    if (!userId) {
      setRows([]);
      setLoading(false);
      return;
    }
    try {
      const res = await mobileApi.history(userId);
      setRows(
        res.items.map((item) => {
          const type = item.type.toLowerCase();
          const icon: IconName = type.includes("deposit")
            ? "receive"
            : type.includes("payout") || type.includes("withdraw")
              ? "check"
              : type.includes("gift")
                ? "gift"
                : "swap";
          return {
            id: item.id,
            icon,
            title: `${item.type} · ${item.status}`,
            subtitle: new Date(item.createdAt).toLocaleString(),
            filter: "Transactions",
            href: `/receipt/${item.id}`,
          };
        }),
      );
      setError(null);
    } catch (err) {
      setRows([]);
      setError(
        err instanceof Error ? err.message : t("mobile.notifications.loadFailed"),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const visible = useMemo(
    () => rows.filter((n) => filter === "All" || n.filter === filter),
    [filter, rows],
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Header title={t("mobile.notifications.title")} onBack={() => router.back()} />
      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Pill
            key={f.id}
            label={t(f.key)}
            active={filter === f.id}
            onPress={() => setFilter(f.id)}
          />
        ))}
      </View>
      {loading ? <SkeletonList rows={4} /> : null}
      {!loading
        ? visible.map((n) => (
            <ListItem
              key={n.id}
              icon={
                <View style={styles.ic}>
                  <Icon name={n.icon} color={colors.ink} />
                </View>
              }
              title={n.title}
              subtitle={n.subtitle}
              onPress={() => router.push(n.href as never)}
            />
          ))
        : null}
      {!loading && visible.length === 0 ? (
        <EmptyState
          icon="bell"
          title={t("mobile.notifications.empty.title")}
          body={t("mobile.notifications.empty.body")}
        />
      ) : null}
      <ErrorText>{error}</ErrorText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shell: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 48 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  ic: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
});
