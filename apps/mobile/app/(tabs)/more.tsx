import { ScrollView, StyleSheet, Text, Pressable, View } from "react-native";
import { router } from "expo-router";
import { Title, Muted, PrimaryButton } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";
import { endSession, getUserId } from "@/lib/session";
import { getRefreshToken, mobileApi } from "@/lib/api";

const LINKS = [
  { href: "/kyc-intro", title: "KYC", sub: "Verify identity for higher limits" },
  { href: "/security", title: "Security", sub: "PIN, TOTP, biometrics" },
  { href: "/savings", title: "Savings", sub: "Pause, run, unlock auto plans" },
  { href: "/referrals", title: "Referrals", sub: "Invite, apply codes & rewards" },
  { href: "/business", title: "Business", sub: "Orgs, KYB, API keys, webhooks" },
  { href: "/ops", title: "Ops", sub: "Staff flags, fraud queue, screening" },
  { href: "/support", title: "Support", sub: "Tickets & help" },
  { href: "/settings", title: "Settings", sub: "Country, app & session" },
] as const;

export default function MoreTab() {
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
      <Title>More</Title>
      <Muted>Identity, security, and account tools.</Muted>
      {LINKS.map((l) => (
        <Pressable key={l.href} style={styles.card} onPress={() => router.push(l.href)}>
          <View>
            <Text style={styles.cardTitle}>{l.title}</Text>
            <Text style={styles.cardSub}>{l.sub}</Text>
          </View>
          <Text style={styles.chev}>›</Text>
        </Pressable>
      ))}
      <PrimaryButton label="Sign out" onPress={() => void logout()} />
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
