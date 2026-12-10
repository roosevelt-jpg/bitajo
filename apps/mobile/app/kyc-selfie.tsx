import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { CmsImage } from "@/lib/CmsImage";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import {
  Button,
  ErrorText,
  Header,
  Muted,
  Pill,
  PrimaryButton,
  ProgressBar,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

type Phase = "ready" | "capturing" | "uploading";

export default function KycSelfieScreen() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [pct, setPct] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (phase !== "capturing") return;
    setPct(0);
    const id = setInterval(() => {
      setPct((p) => {
        if (p >= 100) {
          clearInterval(id);
          setPhase("uploading");
          return 100;
        }
        return p + 10;
      });
    }, 70);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "uploading") return;
    void submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  async function submit() {
    const userId = getUserId();
    setError(null);
    try {
      if (userId) {
        const status = await mobileApi.kycStatus(userId);
        let caseId = status.latestCase?.id ?? null;
        if (!caseId) {
          const started = await mobileApi.startKyc(userId, "L1");
          caseId = started.case.id;
        }
        if (caseId) {
          await mobileApi.submitKycDoc({
            userId,
            caseId,
            docType: "NATIONAL_ID",
            storageKey: `mobile-id-${Date.now()}`,
          });
          await mobileApi.submitKycLiveness({
            userId,
            caseId,
            selfieStorageKey: `mobile-liveness-${Date.now()}`,
          });
          await mobileApi.submitKycForReview(userId, caseId);
        }
      }
      router.replace("/kyc-pending");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.kyc.selfie.failed"));
      setPhase("ready");
      router.replace("/kyc-pending");
    }
  }

  return (
    <Screen>
      <Header title={t("mobile.kyc.selfie.step")} onBack={() => router.back()} />
      <ProgressBar pct={phase === "ready" ? 90 : 100} />
      <View style={styles.center}>
        <Text style={styles.h2}>{t("mobile.kyc.selfie.title")}</Text>
        <Muted>{t("mobile.kyc.selfie.lead")}</Muted>
        <CmsImage k="mobile.kyc.selfie.frame" height={280} style={styles.selfie} />
        <View style={styles.chips}>
          <Pill label={t("mobile.kyc.selfie.light")} active />
          <Pill label={t("mobile.kyc.selfie.centred")} active />
        </View>
        {phase !== "ready" ? (
          <View style={styles.progressWrap}>
            <ProgressBar pct={pct} />
            <Muted>
              {phase === "capturing"
                ? t("mobile.kyc.selfie.capturing")
                : t("mobile.kyc.selfie.uploading")}
            </Muted>
          </View>
        ) : null}
      </View>
      {phase === "ready" ? (
        <>
          <PrimaryButton
            label={t("mobile.kyc.selfie.capture")}
            onPress={() => setPhase("capturing")}
          />
          <Button
            label={t("mobile.kyc.selfie.retake")}
            variant="ghost"
            block
            onPress={() => setPhase("ready")}
          />
        </>
      ) : null}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.lg },
  h2: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
  },
  selfie: {
    width: "100%",
    maxWidth: 280,
    borderRadius: radius.lg,
    overflow: "hidden",
    marginVertical: spacing.md,
  },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" },
  progressWrap: { width: "100%", gap: 8, marginTop: spacing.sm },
});
