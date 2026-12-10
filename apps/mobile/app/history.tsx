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

function demoRows(): Row[] {
  return [
    {
      id: "d1",
      title: t("mobile.history.demo.soldUsdt"),
      subtitle: "11:02 · GTBank",
      amount: "+₦792,610",
      tone: "up",
      icon: "minus",
      href: "/receipt/BTJ-24D9-7781",
      group: t("mobile.history.group.today"),
      filter: "Trades",
    },
    {
      id: "d2",
      title: t("mobile.history.demo.receivedBtc"),
      subtitle: "09:14",
      amount: "+0.0021 BTC",
      tone: "up",
      icon: "receive",
      href: "/receipt/BTJ-BTC-0914",
      group: t("mobile.history.group.today"),
      filter: "Transfers",
    },
    {
      id: "d3",
      title: t("mobile.history.demo.amazon"),
      subtitle: `08:40 · ${t("mobile.history.demo.pending")}`,
      amount: "₦118,000",
      icon: "gift",
      href: "/giftcards/trade/GC-4471",
      group: t("mobile.history.group.today"),
      filter: "Cards",
    },
    {
      id: "d4",
      title: t("mobile.history.demo.toTag"),
      subtitle: "19:22",
      amount: "−50 USDT",
      icon: "send",
      href: "/receipt/BTJ-TAG-1922",
      group: t("mobile.history.group.yesterday"),
      filter: "Transfers",
    },
    {
      id: "d5",
      title: t("mobile.history.demo.netflix"),
      subtitle: "07:00",
      amount: "−$15.49",
      icon: "card",
      href: "/receipt/BTJ-CARD-0700",
      group: t("mobile.history.group.yesterday"),
      filter: "Cards",
    },
    {
      id: "d6",
      title: t("mobile.history.demo.toBank"),
      subtitle: t("mobile.history.demo.failed"),
      amount: "−₦75,000",
      tone: "down",
      icon: "send",
      href: "/receipt/BTJ-BANK-FAIL",
      group: t("mobile.history.group.yesterday"),
      filter: "Transfers",
    },
  ];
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
      setItems(demoRows());
      setLoading(false);
      return;
    }
    try {
      const res = await mobileApi.history(userId);
      if (!res.items.length) {
        setItems(demoRows());
      } else {
        setItems(
          res.items.map((item) => ({
            id: `${item.type}-${item.id}`,
            title: `${item.type} · ${item.status}`,
            subtitle: new Date(item.createdAt).toLocaleString(),
            amount:
              item.amountMinor && item.assetCode
                ? `${(Number(item.amountMinor) / 100).toLocaleString()} ${item.assetCode}`
                : "—",
            icon: item.type.toLowerCase().includes("deposit")
              ? "receive"
              : item.type.toLowerCase().includes("payout")
                ? "send"
                : "swap",
            href: `/receipt/${item.id}`,
            group: t("mobile.history.group.recent"),
            filter: "All",
          })),
        );
      }
      setError(null);
    } catch (err) {
      setItems(demoRows());
      setError(err instanceof Error ? err.message : "History failed");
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
