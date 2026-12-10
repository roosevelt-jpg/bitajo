import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Icon, type IconName } from "@/lib/Icon";
import { Header, ListItem, Pill } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

const SAMPLE: Array<{
  id: string;
  icon: IconName;
  title: string;
  subtitle: string;
  tone?: "up" | "warn";
  filter: string;
  href: string;
}> = [
  {
    id: "1",
    icon: "check",
    title: "₦792,610 paid to GTBank",
    subtitle: "9 min ago",
    tone: "up",
    filter: "Transactions",
    href: "/receipt/BTJ-24D9-7781",
  },
  {
    id: "2",
    icon: "receive",
    title: "You received 0.0021 BTC",
    subtitle: "2 h ago",
    filter: "Transactions",
    href: "/receipt/BTJ-BTC-0914",
  },
  {
    id: "3",
    icon: "shield",
    title: "New login on Chrome",
    subtitle: "Yesterday · Not you?",
    tone: "warn",
    filter: "Security",
    href: "/security",
  },
  {
    id: "4",
    icon: "gift",
    title: "Gift card approved",
    subtitle: "Dec 7",
    filter: "Offers",
    href: "/giftcards/trade/GC-4471",
  },
  {
    id: "5",
    icon: "trend",
    title: "BTC passed $95,000",
    subtitle: "Dec 6",
    filter: "Offers",
    href: "/markets",
  },
];

export default function NotificationsScreen() {
  const [filter, setFilter] = useState("All");
  const rows = useMemo(
    () => SAMPLE.filter((n) => filter === "All" || n.filter === filter),
    [filter],
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Header title="Notifications" onBack={() => router.back()} />
      <View style={styles.chips}>
        {["All", "Transactions", "Security", "Offers"].map((f) => (
          <Pill key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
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
