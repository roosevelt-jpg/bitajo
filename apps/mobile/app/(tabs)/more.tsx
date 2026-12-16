import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, Pressable, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Title, Muted, PrimaryButton } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";
import { endSession, getUserId } from "@/lib/session";
import { getRefreshToken, mobileApi } from "@/lib/api";

const LINKS = [
  {
    href: "/kyc-intro",
    titleKey: "mobile.more.link.kyc",
    subKey: "mobile.more.link.kyc.sub",
  },
  {
    href: "/security",
    titleKey: "mobile.more.link.security",
    subKey: "mobile.more.link.security.sub",
  },
  {
    href: "/savings",
    titleKey: "mobile.more.link.savings",
    subKey: "mobile.more.link.savings.sub",
  },
  {
    href: "/referrals",
    titleKey: "mobile.more.link.referrals",
    subKey: "mobile.more.link.referrals.sub",
  },
  {
    href: "/business",
    titleKey: "mobile.more.link.business",
    subKey: "mobile.more.link.business.sub",
  },
  {
    href: "/support",
    titleKey: "mobile.more.link.support",
    subKey: "mobile.more.link.support.sub",
  },
  {
    href: "/settings",
    titleKey: "mobile.more.link.settings",
    subKey: "mobile.more.link.settings.sub",
  },
] as const;

export default function MoreTab() {
  const [staff, setStaff] = useState(false);
  useEffect(() => {
    if (!getUserId()) return;
    void mobileApi
      .opsMe()
      .then((me) => setStaff(Boolean(me.role)))
      .catch(() => setStaff(false));
  }, []);
  async function logout() {
    try {
      const rt = getRefreshToken();
      if (rt && getUserId()) await mobileApi.logout(rt);
    } catch {
      // ignore
    }
    await endSession();
    router.replace("/login");
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Title>{t("mobile.more.title")}</Title>
      <Muted>{t("mobile.more.lead")}</Muted>
      {staff ? (
        <Pressable style={styles.card} onPress={() => router.push("/ops")}>
          <View>
            <Text style={styles.cardTitle}>{t("mobile.more.link.ops")}</Text>
            <Text style={styles.cardSub}>{t("mobile.more.link.ops.sub")}</Text>
          </View>
          <Icon name="right" color={colors.muted} />
        </Pressable>
      ) : null}
      {LINKS.map((l) => (
        <Pressable key={l.href} style={styles.card} onPress={() => router.push(l.href)}>
          <View>
            <Text style={styles.cardTitle}>{t(l.titleKey)}</Text>
            <Text style={styles.cardSub}>{t(l.subKey)}</Text>
          </View>
          <Icon name="right" color={colors.muted} />
        </Pressable>
      ))}
      <PrimaryButton label={t("mobile.more.signOut")} onPress={() => void logout()} />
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
