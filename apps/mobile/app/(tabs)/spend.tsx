import { ScrollView, StyleSheet, Text, Pressable, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Title, Muted } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

const LINKS = [
  {
    href: "/cards",
    titleKey: "mobile.spend.cards",
    subKey: "mobile.spend.cards.sub",
  },
  {
    href: "/bills",
    titleKey: "mobile.spend.bills",
    subKey: "mobile.spend.bills.sub",
  },
  {
    href: "/gift-cards",
    titleKey: "mobile.spend.giftcards",
    subKey: "mobile.spend.giftcards.sub",
  },
  {
    href: "/usd",
    titleKey: "mobile.spend.usd",
    subKey: "mobile.spend.usd.sub",
  },
  {
    href: "/checkout",
    titleKey: "mobile.spend.checkout",
    subKey: "mobile.spend.checkout.sub",
  },
] as const;

export default function SpendTab() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Title>{t("mobile.spend.title")}</Title>
      <Muted>{t("mobile.spend.lead")}</Muted>
      {LINKS.map((l) => (
        <Pressable key={l.href} style={styles.card} onPress={() => router.push(l.href)}>
          <View>
            <Text style={styles.cardTitle}>{t(l.titleKey)}</Text>
            <Text style={styles.cardSub}>{t(l.subKey)}</Text>
          </View>
          <Icon name="right" color={colors.muted} />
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
