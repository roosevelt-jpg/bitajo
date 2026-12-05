import { useCallback, useEffect, useState } from "react";
import { Text } from "react-native";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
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
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    const res = await mobileApi.referralSummary(userId);
    setSummary(JSON.stringify(res));
    if (typeof res.code === "string") setCode(res.code);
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
    try {
      const res = await mobileApi.ensureReferralCode(userId);
      const value = typeof res.code === "string" ? res.code : res.code.code;
      setCode(value);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Code failed");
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
        <OkText>{summary}</OkText>
      </Panel>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
