import { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { CmsImage } from "@/lib/CmsImage";
import { getUserId } from "@/lib/session";
import { t } from "@/lib/content";
import { Icon, type IconName } from "@/lib/Icon";
import {
  EmptyState,
  ErrorText,
  Field,
  Header,
  ListItem,
  Muted,
  Pill,
  SkeletonList,
} from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

type Row = {
  id: string;
  title: string;
  subtitle: string;
  amount: string;
  tone?: "up" | "down" | "muted";
  icon: IconName;
  href: string;
  group: string;
  filter: string;
};

const FILTERS = [
  { id: "All", key: "mobile.history.filter.all" },
  { id: "Trades", key: "mobile.history.filter.trades" },
  { id: "Transfers", key: "mobile.history.filter.transfers" },
  { id: "Cards", key: "mobile.history.filter.cards" },
  { id: "Bills", key: "mobile.history.filter.bills" },
] as const;

function mapHistoryItem(item: {
  id: string;
  type: string;
  status: string;
  amountMinor?: string;
  assetCode?: string;
  createdAt: string;
}): Row {
  const type = item.type.toLowerCase();
  const icon: IconName = type.includes("deposit")
    ? "receive"
    : type.includes("payout") || type.includes("withdraw")
      ? "send"
      : type.includes("gift")
        ? "gift"
        : type.includes("card")
          ? "card"
          : "swap";
  const filter =
    type.includes("gift") || type.includes("card")
      ? "Cards"
      : type.includes("bill")
        ? "Bills"
        : type.includes("convert") || type.includes("trade") || type.includes("sell") || type.includes("buy")
          ? "Trades"
          : "Transfers";
  return {
    id: `${item.type}-${item.id}`,
    title: `${item.type} · ${item.status}`,
    subtitle: new Date(item.createdAt).toLocaleString(),
    amount:
      item.amountMinor && item.assetCode
        ? `${(Number(item.amountMinor) / 100).toLocaleString()} ${item.assetCode}`
        : "—",
    tone: type.includes("deposit") ? "up" : undefined,
    icon,
    href: `/receipt/${item.id}`,
    group: t("mobile.history.group.recent"),
    filter,
  };
}

export default function HistoryScreen() {
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("All");
  const [q, setQ] = useState("");

  const refresh = useCallback(async () => {
    const userId = getUserId();
    setLoading(true);
    if (!userId) {
      setItems([]);
      setLoading(false);
      return;
    }
    try {
      const res = await mobileApi.history(userId);
      setItems(res.items.map(mapHistoryItem));
      setError(null);
    } catch (err) {
      setItems([]);
      setError(err instanceof Error ? err.message : t("mobile.history.empty.title"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (filter !== "All" && i.filter !== filter) return false;
      if (!q.trim()) return true;
      const hay = `${i.title} ${i.subtitle} ${i.amount}`.toLowerCase();
      return hay.includes(q.trim().toLowerCase());
    });
  }, [items, filter, q]);

  const groups = useMemo(() => {
    const map = new Map<string, Row[]>();
    for (const row of filtered) {
      const list = map.get(row.group) ?? [];
      list.push(row);
      map.set(row.group, list);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Header
        title={t("mobile.history.title")}
        onBack={() => router.back()}
        right={<Icon name="filter" color={colors.ink} />}
      />
      <Field
        value={q}
        onChangeText={setQ}
        placeholder={t("mobile.history.search")}
        autoCapitalize="none"
      />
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
      {loading ? <SkeletonList rows={5} /> : null}
      {!loading
        ? groups.map(([group, rows]) => (
            <View key={group} style={{ gap: 4 }}>
              <Muted>{group}</Muted>
              {rows.map((item) => (
                <ListItem
                  key={item.id}
                  icon={
                    <View style={styles.ic}>
                      <Icon name={item.icon} color={colors.ink} />
                    </View>
                  }
                  title={item.title}
                  subtitle={item.subtitle}
                  right={
                    <Text
                      style={[
                        styles.amount,
                        item.tone === "up" && { color: colors.up },
                        item.tone === "down" && { color: colors.down },
                      ]}
                    >
                      {item.amount}
                    </Text>
                  }
                  onPress={() => router.push(item.href as never)}
                />
              ))}
            </View>
          ))
        : null}
      {!loading && filtered.length === 0 ? (
        <View style={styles.empty}>
          <CmsImage k="mobile.empty.history" height={120} />
          <EmptyState
            icon="list"
            title={t("mobile.history.empty.title")}
            body={t("mobile.history.empty.body")}
          />
        </View>
      ) : null}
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
    fontFamily: fonts.textBold,
  },
  empty: { alignItems: "center", gap: spacing.sm, paddingTop: spacing.md },
});
