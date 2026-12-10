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

export default function KycScreen() {
  const [tier, setTier] = useState("L0");
  const [docs, setDocs] = useState<string[]>([]);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    const res = await mobileApi.kycStatus(userId);
    setTier(res.kycTier);
    setDocs(res.requiredDocs);
    setCaseId(res.latestCase?.id ?? null);
  }, []);

  useEffect(() => {
    void refresh().catch((err) =>
      setError(err instanceof Error ? err.message : "KYC status failed"),
    );
  }, [refresh]);

  async function start() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.startKyc(userId, "L1");
      setCaseId(res.case.id);
      setDocs(res.requiredDocs);
      setMessage("Case started — submit docs then decide");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Start failed");
    } finally {
      setBusy(false);
    }
  }

  async function submitAll() {
    const userId = getUserId();
    if (!userId || !caseId) return;
    setBusy(true);
    setError(null);
    try {
      for (const docType of docs) {
        if (docType === "SELFIE_LIVENESS") {
          await mobileApi.submitKycLiveness({
            userId,
            caseId,
            selfieStorageKey: `mobile-liveness-${Date.now()}`,
          });
        } else {
          await mobileApi.submitKycDoc({
            userId,
            caseId,
            docType,
            storageKey: `mobile-${docType}-${Date.now()}`,
          });
        }
      }
      const submitted = await mobileApi.submitKycForReview(userId, caseId);
      setMessage(`Submitted · ${submitted.case.status} · tier ${submitted.kycTier}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submit failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>KYC</Title>
      <Muted>Staff review only — public self-approve disabled (CRY-27).</Muted>
      <Panel>
        <Text style={{ color: colors.sand, fontWeight: "700" }}>Current tier: {tier}</Text>
        <Muted>{caseId ? `Case ${caseId}` : "No open case"}</Muted>
        <Muted>Required: {docs.join(", ") || "—"}</Muted>
      </Panel>
      <PrimaryButton label="Start L1" busy={busy} onPress={() => void start()} />
      <PrimaryButton
        label="Upload docs + submit for review"
        busy={busy}
        disabled={!caseId}
        onPress={() => void submitAll()}
      />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
