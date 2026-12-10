import { ScrollView, StyleSheet, Text, Pressable, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Title, Muted } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

const LINKS = [
  {
    href: "/deposit",
    titleKey: "mobile.move.deposit",
    subKey: "mobile.move.deposit.sub",
  },
  {
    href: "/withdraw",
    titleKey: "mobile.move.withdraw",
    subKey: "mobile.move.withdraw.sub",
  },
  {
    href: "/convert",
    titleKey: "mobile.move.convert",
    subKey: "mobile.move.convert.sub",
  },
  {
    href: "/send",
    titleKey: "mobile.move.send",
    subKey: "mobile.move.send.sub",
  },
  {
    href: "/crypto-withdraw",
    titleKey: "mobile.move.crypto",
    subKey: "mobile.move.crypto.sub",
  },
  {
    href: "/history",
    titleKey: "mobile.move.history",
    subKey: "mobile.move.history.sub",
  },
] as const;

export default function MoveTab() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Title>{t("mobile.move.title")}</Title>
      <Muted>{t("mobile.move.lead")}</Muted>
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
