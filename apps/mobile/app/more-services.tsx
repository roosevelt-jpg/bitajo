import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon, type IconName } from "@/lib/Icon";
import { Header } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

const ITEMS: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/add-money", label: "Add money", icon: "plus" },
  { href: "/buy", label: "Buy", icon: "plus" },
  { href: "/sell", label: "Sell", icon: "minus" },
  { href: "/swap", label: "Swap", icon: "swap" },
  { href: "/send", label: "Send", icon: "send" },
  { href: "/crypto-withdraw", label: "Crypto out", icon: "send" },
  { href: "/gift-cards", label: "Gift cards", icon: "gift" },
  { href: "/bills", label: "Bills", icon: "bolt" },
  { href: "/savings", label: "Savings", icon: "piggy" },
  { href: "/paylinks", label: "Pay links", icon: "link" },
  { href: "/markets", label: "Markets", icon: "trend" },
  { href: "/usd", label: "USD account", icon: "building" },
  { href: "/referrals", label: "Rewards", icon: "star" },
  { href: "/history", label: "History", icon: "list" },
  { href: "/scan", label: "Scan to pay", icon: "qr" },
  { href: "/support", label: "Support", icon: "chat" },
  { href: "/settings", label: "Settings", icon: "gear" },
];

export default function MoreServicesScreen() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Header title="More" onBack={() => router.back()} />
      <View style={styles.grid}>
        {ITEMS.map((item) => (
          <Pressable
            key={item.href}
            style={styles.tile}
            onPress={() => router.push(item.href as never)}
          >
            <View style={styles.ic}>
              <Icon name={item.icon} color={colors.ink} />
            </View>
            <Text style={styles.label}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shell: { padding: spacing.lg, gap: spacing.md, paddingBottom: 48 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  tile: { width: "22%", alignItems: "center", gap: 6 },
  ic: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.ink,
    textAlign: "center",
    fontFamily: fonts.textSemi,
  },
});
