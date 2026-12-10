import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, Pressable, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Avatar, Muted, PrimaryButton, Switch, Title } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";
import { endSession, getUserId } from "@/lib/session";
import { getRefreshToken, mobileApi } from "@/lib/api";
import {
  getColorScheme,
  hydrateTheme,
  isDarkTheme,
  setColorScheme,
  subscribeTheme,
} from "@/lib/theme-mode";

const LINKS = [
  { href: "/personal", title: "Personal details", sub: "Name, email, phone, @tag", icon: "user" as const },
  { href: "/kyc-intro", title: "Verification", sub: "KYC tiers and limits", icon: "id" as const },
  { href: "/banks", title: "Bank accounts", sub: "Payout destinations", icon: "building" as const },
  { href: "/security", title: "Security", sub: "PIN, TOTP, biometrics", icon: "shield" as const },
  { href: "/notif-settings", title: "Notifications", sub: "Deposits, logins, prices", icon: "bell" as const },
  { href: "/referrals", title: "Rewards", sub: "Invite friends, earn $5 each", icon: "star" as const },
  { href: "/paylinks", title: "Pay links", sub: "Create and share payment links", icon: "link" as const },
  { href: "/savings", title: "Savings", sub: "Vaults and auto plans", icon: "piggy" as const },
  { href: "/support", title: "Help and support", sub: "Tickets & hours", icon: "help" as const },
  { href: "/legal", title: "Legal", sub: "Terms, privacy, licences", icon: "file" as const },
  { href: "/settings", title: "Settings", sub: "Country, app & session", icon: "gear" as const },
] as const;

export default function MeTab() {
  const [, setTick] = useState(0);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    void hydrateTheme().then(() => setDark(isDarkTheme()));
    return subscribeTheme(() => {
      setDark(isDarkTheme());
      setTick((n) => n + 1);
    });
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

  async function toggleDark(next: boolean) {
    await setColorScheme(next ? "dark" : "light");
    setDark(next);
    // Remount tab tree so StyleSheets pick up mutated tokens.
    router.replace("/(tabs)/me");
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <View style={styles.head}>
        <Avatar initials="AO" size={64} />
        <Title>{t("mobile.me.title")}</Title>
        <Muted>Identity, security, and account tools.</Muted>
      </View>
      {LINKS.map((l) => (
        <Pressable key={l.href} style={styles.card} onPress={() => router.push(l.href)}>
          <View style={styles.ic}>
            <Icon name={l.icon} color={colors.ink} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{l.title}</Text>
            <Text style={styles.cardSub}>{l.sub}</Text>
          </View>
          <Icon name="right" color={colors.muted} />
        </Pressable>
      ))}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Dark mode</Text>
        <Switch value={dark || getColorScheme() === "dark"} onChange={(v) => void toggleDark(v)} />
      </View>
      <PrimaryButton label="Sign out" onPress={() => void logout()} />
      <Muted>Version 1.0.0</Muted>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shell: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 48 },
  head: { alignItems: "center", gap: 6, marginBottom: spacing.md },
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
