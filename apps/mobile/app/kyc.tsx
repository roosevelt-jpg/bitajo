import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { getUserId } from "@/lib/session";
import {
  Button,
  ErrorText,
  Header,
  ListItem,
  Muted,
  OkText,
  Panel,
  ProgressBar,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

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
      <Header title={t("mobile.kyc.title")} onBack={() => router.back()} />
      <ProgressBar pct={80} />
      <Muted>{t("mobile.kyc.lead")}</Muted>
      <Panel soft>
        <Text style={{ color: colors.ink, fontWeight: "700", fontFamily: fonts.textSemi }}>
          Current tier: {tier}
        </Text>
        <Muted>{caseId ? `Case ${caseId}` : "No open case"}</Muted>
      </Panel>
      <ListItem
        icon={
          <View style={pill(colors.upSoft)}>
            <Icon name="check" color={colors.up} />
          </View>
        }
        title={t("mobile.kyc.tier1")}
        subtitle={t("mobile.kyc.tier1.limit")}
        right={<Badge label="Done" tone="up" />}
      />
      <ListItem
        icon={
          <View style={pill(colors.brandSoft)}>
            <Icon name="id" color={colors.brand} />
          </View>
        }
        title={t("mobile.kyc.tier2")}
        subtitle={t("mobile.kyc.tier2.limit")}
        right={<Badge label="Next" tone="brand" />}
      />
      <ListItem
        icon={
          <View style={pill(colors.surface)}>
            <Icon name="home" color={colors.ink} />
          </View>
        }
        title={t("mobile.kyc.tier3")}
        subtitle={t("mobile.kyc.tier3.limit")}
        right={<Badge label="Later" />}
      />
      <Button
        label={t("mobile.kyc.start")}
        busy={busy}
        onPress={() => void start()}
        variant="primary"
        block
      />
      <Button
        label="Upload docs + submit for review"
        busy={busy}
        disabled={!caseId}
        onPress={() => void submitAll()}
        variant="ghost"
        block
      />
      <Button
        label={t("mobile.kyc.skip")}
        onPress={() => router.replace("/(tabs)")}
        variant="ghost"
        block
      />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

function pill(bg: string) {
  return {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: bg,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  };
}

function Badge({ label, tone }: { label: string; tone?: "up" | "brand" }) {
  const bg =
    tone === "up" ? colors.upSoft : tone === "brand" ? colors.brandSoft : colors.surface;
  const fg = tone === "up" ? colors.up : tone === "brand" ? colors.brand : colors.muted;
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: radius.pill,
        backgroundColor: bg,
      }}
    >
      <Text style={{ color: fg, fontSize: 12, fontWeight: "600", fontFamily: fonts.textSemi }}>
        {label}
      </Text>
    </View>
  );
}
