import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t, useBanner } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Banner, Muted, Title } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

const LINKS = [
  {
    href: "/cards",
    titleKey: "mobile.cards.tab.virtual",
    subKey: "mobile.cards.tab.virtual.sub",
    icon: "card" as const,
  },
  {
    href: "/bills",
    titleKey: "mobile.cards.tab.bills",
    subKey: "mobile.cards.tab.bills.sub",
    icon: "bolt" as const,
  },
  {
    href: "/gift-cards",
    titleKey: "mobile.cards.tab.giftcards",
    subKey: "mobile.cards.tab.giftcards.sub",
    icon: "gift" as const,
  },
  {
    href: "/usd",
    titleKey: "mobile.cards.tab.usd",
    subKey: "mobile.cards.tab.usd.sub",
    icon: "globe" as const,
  },
];

export default function CardsTab() {
  const banner = useBanner("mobile.cards");
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Title>{t("mobile.cards.title")}</Title>
      <Muted>{t("mobile.cards.tab.lead")}</Muted>
      {banner ? (
        <Banner
          title={banner.title}
          body={banner.body}
          tone={banner.tone}
          onPress={() => (banner.route ? router.push(banner.route as never) : undefined)}
        />
      ) : null}
      <Pressable style={styles.create} onPress={() => router.push("/card-create")}>
        <Icon name="plus" color={colors.onBrand} />
        <Text style={styles.createText}>{t("mobile.cards.create")}</Text>
      </Pressable>
      {LINKS.map((l) => (
        <Pressable key={l.href} style={styles.card} onPress={() => router.push(l.href)}>
          <View style={styles.ic}>
            <Icon name={l.icon} color={colors.ink} />
          </View>
          <View style={{ flex: 1 }}>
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
  create: {
    minHeight: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginVertical: spacing.sm,
  },
  createText: { color: colors.onBrand, fontWeight: "600", fontFamily: fonts.textSemi },
  card: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  ic: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { color: colors.ink, fontWeight: "700", fontSize: 16, fontFamily: fonts.textSemi },
  cardSub: { color: colors.muted, marginTop: 2, fontFamily: fonts.text },
});
