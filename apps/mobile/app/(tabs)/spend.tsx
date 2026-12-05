import { ScrollView, StyleSheet, Text, Pressable, View } from "react-native";
import { router } from "expo-router";
import { Title, Muted } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

const LINKS = [
  { href: "/cards", title: "Virtual cards", sub: "Issue, freeze, limits, PIN, 3DS, top up" },
  { href: "/bills", title: "Bills", sub: "NG + GH utilities" },
  { href: "/gift-cards", title: "Gift cards", sub: "Buy, sell, and order history" },
  { href: "/usd", title: "USD account", sub: "Receive account + simulate inbound" },
  { href: "/checkout", title: "Checkout", sub: "Merchant payment sessions" },
] as const;

export default function SpendTab() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Title>Spend</Title>
      <Muted>Cards, bills, gift cards, and USD rails.</Muted>
      {LINKS.map((l) => (
        <Pressable key={l.href} style={styles.card} onPress={() => router.push(l.href)}>
          <View>
            <Text style={styles.cardTitle}>{l.title}</Text>
            <Text style={styles.cardSub}>{l.sub}</Text>
          </View>
          <Text style={styles.chev}>›</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shell: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 48 },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    borderRadius: 12,
    padding: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: { color: colors.text, fontWeight: "700", fontSize: 16 },
  cardSub: { color: colors.muted, marginTop: 2 },
  chev: { color: colors.sand, fontSize: 28, fontWeight: "300" },
});
