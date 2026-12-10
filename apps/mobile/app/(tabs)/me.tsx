import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, Pressable, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon, type IconName } from "@/lib/Icon";
import {
  loadProfile,
  profileDisplayName,
  profileInitials,
  type UserProfile,
} from "@/lib/profile";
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
import { installedAppVersion } from "@/lib/version";

const LINKS: Array<{
  href: string;
  titleKey: string;
  subKey: string;
  icon: IconName;
}> = [
  {
    href: "/personal",
    titleKey: "mobile.me.link.personal",
    subKey: "mobile.me.link.personal.sub",
    icon: "user",
  },
  {
    href: "/kyc-intro",
    titleKey: "mobile.me.link.kyc",
    subKey: "mobile.me.link.kyc.sub",
    icon: "id",
  },
  {
    href: "/banks",
    titleKey: "mobile.me.link.banks",
    subKey: "mobile.me.link.banks.sub",
    icon: "building",
  },
  {
    href: "/security",
    titleKey: "mobile.me.link.security",
    subKey: "mobile.me.link.security.sub",
    icon: "shield",
  },
  {
    href: "/notif-settings",
    titleKey: "mobile.me.link.notifs",
    subKey: "mobile.me.link.notifs.sub",
    icon: "bell",
  },
  {
    href: "/referrals",
    titleKey: "mobile.me.link.rewards",
    subKey: "mobile.me.link.rewards.sub",
    icon: "star",
  },
  {
    href: "/paylinks",
    titleKey: "mobile.me.link.paylinks",
    subKey: "mobile.me.link.paylinks.sub",
    icon: "link",
  },
  {
    href: "/savings",
    titleKey: "mobile.me.link.savings",
    subKey: "mobile.me.link.savings.sub",
    icon: "piggy",
  },
  {
    href: "/support",
    titleKey: "mobile.me.link.support",
    subKey: "mobile.me.link.support.sub",
    icon: "help",
  },
  {
    href: "/legal",
    titleKey: "mobile.me.link.legal",
    subKey: "mobile.me.link.legal.sub",
    icon: "file",
  },
  {
    href: "/settings",
    titleKey: "mobile.me.link.settings",
    subKey: "mobile.me.link.settings.sub",
    icon: "gear",
  },
];

export default function MeTab() {
  const [, setTick] = useState(0);
  const [dark, setDark] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    void hydrateTheme().then(() => setDark(isDarkTheme()));
    void loadProfile().then(setProfile);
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
    router.replace("/(tabs)/me");
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <View style={styles.head}>
        <Avatar initials={profile ? profileInitials(profile) : "?"} size={64} />
        <Title>
          {profile && profileDisplayName(profile)
            ? profileDisplayName(profile)
            : t("mobile.me.title")}
        </Title>
        <Muted>{t("mobile.me.lead")}</Muted>
      </View>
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
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t("mobile.me.dark")}</Text>
        <Switch value={dark || getColorScheme() === "dark"} onChange={(v) => void toggleDark(v)} />
      </View>
      <PrimaryButton label={t("mobile.me.signOut")} onPress={() => void logout()} />
      <Muted>{t("mobile.me.version", { version: installedAppVersion() })}</Muted>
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
