import { ScrollView, StyleSheet, Text, Pressable, View } from "react-native";
import { router } from "expo-router";
import { Title, Muted } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

const LINKS = [
  { href: "/deposit", title: "Deposit", sub: "Local VA or simulate credit" },
  { href: "/withdraw", title: "Withdraw", sub: "Bank payout with PIN" },
  { href: "/convert", title: "Convert", sub: "USDT ↔ home fiat" },
  { href: "/send", title: "Send", sub: "P2P to Bitajo users" },
  { href: "/crypto-withdraw", title: "Crypto withdraw", sub: "BTC / USDT / USDC out" },
  { href: "/history", title: "History", sub: "All money movement" },
] as const;

export default function MoveTab() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Title>Move money</Title>
      <Muted>Fund, convert, send, and cash out.</Muted>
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
