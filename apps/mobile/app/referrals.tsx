import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Field,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { colors } from "@/lib/theme";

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

  return (
    <Screen>
      <Title>Referrals</Title>
      <Muted>Share your code — first deposit auto-qualifies rewards.</Muted>
      <PrimaryButton label="Get my code" busy={busy} onPress={() => void ensure()} />
      <Panel>
        <Text style={{ color: colors.sand, fontWeight: "700", fontSize: 20 }}>
          {code ?? "—"}
        </Text>
        <Muted>{`Invited ${invited}`}</Muted>
      </Panel>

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

      {rewards.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Muted>Rewards</Muted>
          {rewards.map((r) => (
            <Panel key={r.id}>
              <Text style={{ color: colors.text }}>
                {r.amountMinor} {r.assetCode} · {r.status}
              </Text>
            </Panel>
          ))}
        </View>
      ) : null}

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
