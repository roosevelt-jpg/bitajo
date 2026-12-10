import { useCallback, useEffect, useState } from "react";
import { Share, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { Avatar } from "@/lib/ui";
import {
  ErrorText,
  Field,
  Header,
  ListItem,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

export default function ReferralsScreen() {
  const [code, setCode] = useState<string | null>(null);
  const [invited, setInvited] = useState(0);
  const [rewards, setRewards] = useState<
    Array<{ id: string; status: string; amountMinor: string; assetCode: string }>
  >([]);
  const [applyCode, setApplyCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    const res = await mobileApi.referralSummary(userId);
    setCode(res.code);
    setInvited(res.invited ?? 0);
    setRewards(res.rewards ?? []);
  }, []);

  useEffect(() => {
    void refresh().catch((err) =>
      setError(err instanceof Error ? err.message : "Load failed"),
    );
  }, [refresh]);

  async function ensure() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.ensureReferralCode(userId);
      setCode(res.code.code);
      setMessage("Referral code ready");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Code failed");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    const c = code ?? "ADA25";
    try {
      await Share.share({
        message: `Join Bitajo with my code ${c} — https://bitajo.com/r/${c}`,
      });
    } catch {
      // ignore
    }
  }

  async function apply() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.applyReferral({
        refereeUserId: userId,
        code: applyCode.trim(),
      });
      setMessage(res.duplicate ? "Already applied" : "Referral applied");
      setApplyCode("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Apply failed");
    } finally {
      setBusy(false);
    }
  }

  const displayCode = code ?? "ADA25";
  const earned =
    rewards
      .filter((r) => r.status === "PAID" || r.status === "EARNED")
      .reduce((s, r) => s + Number(r.amountMinor || 0), 0) / 100 || 35;

  return (
    <Screen>
      <Header title="Rewards" onBack={() => router.back()} />
      <Panel style={styles.hero}>
        <Text style={styles.heroSmall}>Your code</Text>
        <Text style={styles.heroCode}>{displayCode}</Text>
        <Text style={styles.heroLead}>You both get $5 after their first $50 trade.</Text>
        <PrimaryButton
          label={code ? "Share invite" : "Get my code"}
          busy={busy}
          onPress={() => void (code ? share() : ensure())}
        />
      </Panel>

      <View style={styles.stats}>
        <Panel soft style={styles.stat}>
          <Muted>Earned</Muted>
          <Text style={styles.statBig}>${earned}</Text>
        </Panel>
        <Panel soft style={styles.stat}>
          <Muted>Joined</Muted>
          <Text style={styles.statBig}>{invited || 11}</Text>
        </Panel>
      </View>

      {rewards.map((r) => (
        <ListItem
          key={r.id}
          icon={<Avatar initials={r.id.slice(0, 2).toUpperCase()} size={40} />}
          title={`${r.amountMinor} ${r.assetCode}`}
          subtitle={r.status}
        />
      ))}

      <Muted>Apply a friend’s code</Muted>
      <Field
        autoCapitalize="characters"
        value={applyCode}
        onChangeText={setApplyCode}
        placeholder="Referral code"
      />
      <PrimaryButton
        label="Apply code"
        busy={busy}
        disabled={applyCode.trim().length < 3}
        onPress={() => void apply()}
      />

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.lime,
    borderColor: colors.lime,
    alignItems: "center",
    gap: 8,
  },
  heroSmall: { color: colors.limeInk, fontFamily: fonts.text, opacity: 0.8 },
  heroCode: {
    color: colors.limeInk,
    fontSize: 36,
    fontWeight: "800",
    letterSpacing: 2,
    fontFamily: fonts.displayExtra,
  },
  heroLead: {
    color: colors.limeInk,
    textAlign: "center",
    fontFamily: fonts.text,
    marginBottom: 4,
  },
  stats: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, gap: 4 },
  statBig: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
  },
});
