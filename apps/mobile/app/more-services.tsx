import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon, type IconName } from "@/lib/Icon";
import { Header } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

const ITEMS: Array<{ href: string; labelKey: string; icon: IconName }> = [
  { href: "/add-money", labelKey: "mobile.more.svc.add", icon: "plus" },
  { href: "/buy", labelKey: "mobile.more.svc.buy", icon: "plus" },
  { href: "/sell", labelKey: "mobile.more.svc.sell", icon: "minus" },
  { href: "/swap", labelKey: "mobile.more.svc.swap", icon: "swap" },
  { href: "/send", labelKey: "mobile.more.svc.send", icon: "send" },
  { href: "/send-crypto", labelKey: "mobile.more.svc.crypto", icon: "send" },
  { href: "/gift-cards", labelKey: "mobile.more.svc.giftcards", icon: "gift" },
  { href: "/bills", labelKey: "mobile.more.svc.bills", icon: "bolt" },
  { href: "/savings", labelKey: "mobile.more.svc.savings", icon: "piggy" },
  { href: "/paylinks", labelKey: "mobile.more.svc.paylinks", icon: "link" },
  { href: "/markets", labelKey: "mobile.more.svc.markets", icon: "trend" },
  { href: "/get-paid", labelKey: "mobile.more.svc.getPaid", icon: "receive" },
  { href: "/usd", labelKey: "mobile.more.svc.usd", icon: "building" },
  { href: "/referrals", labelKey: "mobile.more.svc.rewards", icon: "star" },
  { href: "/history", labelKey: "mobile.more.svc.history", icon: "list" },
  { href: "/scan", labelKey: "mobile.more.svc.scan", icon: "qr" },
  { href: "/support", labelKey: "mobile.more.svc.support", icon: "chat" },
  { href: "/settings", labelKey: "mobile.more.svc.settings", icon: "gear" },
];

export default function MoreServicesScreen() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Header title={t("mobile.more.title")} onBack={() => router.back()} />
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
            <Text style={styles.label}>{t(item.labelKey)}</Text>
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
