import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon, type IconName } from "@/lib/Icon";
import { Header, ListItem, Pill } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

const FILTERS = [
  { id: "All", key: "mobile.notifications.filter.all" },
  { id: "Transactions", key: "mobile.notifications.filter.tx" },
  { id: "Security", key: "mobile.notifications.filter.security" },
  { id: "Offers", key: "mobile.notifications.filter.offers" },
] as const;

function sampleRows(): Array<{
  id: string;
  icon: IconName;
  title: string;
  subtitle: string;
  tone?: "up" | "warn";
  filter: string;
  href: string;
}> {
  return [
    {
      id: "1",
      icon: "check",
      title: t("mobile.notifications.demo.paid"),
      subtitle: t("mobile.notifications.demo.paid.sub"),
      tone: "up",
      filter: "Transactions",
      href: "/receipt/BTJ-24D9-7781",
    },
    {
      id: "2",
      icon: "receive",
      title: t("mobile.notifications.demo.btc"),
      subtitle: t("mobile.notifications.demo.btc.sub"),
      filter: "Transactions",
      href: "/receipt/BTJ-BTC-0914",
    },
    {
      id: "3",
      icon: "shield",
      title: t("mobile.notifications.demo.login"),
      subtitle: t("mobile.notifications.demo.login.sub"),
      tone: "warn",
      filter: "Security",
      href: "/security",
    },
    {
      id: "4",
      icon: "gift",
      title: t("mobile.notifications.demo.gc"),
      subtitle: t("mobile.notifications.demo.gc.sub"),
      filter: "Offers",
      href: "/giftcards/trade/GC-4471",
    },
    {
      id: "5",
      icon: "trend",
      title: t("mobile.notifications.demo.btcPrice"),
      subtitle: t("mobile.notifications.demo.btcPrice.sub"),
      filter: "Offers",
      href: "/markets",
    },
  ];
}

export default function NotificationsScreen() {
  const [filter, setFilter] = useState("All");
  const sample = useMemo(() => sampleRows(), []);
  const rows = useMemo(
    () => sample.filter((n) => filter === "All" || n.filter === filter),
    [filter, sample],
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
      {rows.map((n) => (
        <ListItem
          key={n.id}
          icon={
            <View
              style={[
                styles.ic,
                n.tone === "up" && { backgroundColor: colors.upSoft },
                n.tone === "warn" && { backgroundColor: colors.warnSoft },
              ]}
            >
              <Icon
                name={n.icon}
                color={
                  n.tone === "up" ? colors.up : n.tone === "warn" ? colors.warn : colors.ink
                }
              />
            </View>
          }
          title={n.title}
          subtitle={n.subtitle}
          onPress={() => router.push(n.href as never)}
        />
      ))}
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
