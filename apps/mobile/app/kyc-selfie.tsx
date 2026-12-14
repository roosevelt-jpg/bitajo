import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { CameraCapture } from "@/lib/CameraCapture";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { kvGet } from "@/lib/kv";
import { loadCountry } from "@/lib/country";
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

type Phase = "ready" | "captured" | "uploading";

async function imageDataUrl(uri: string): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the photo"));
    reader.readAsDataURL(blob);
  });
}

export default function KycSelfieScreen() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [uri, setUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!uri) return;
    const userId = getUserId();
    setError(null);
    setPhase("uploading");
    try {
      if (userId) {
        const status = await mobileApi.kycStatus(userId);
        let caseId = status.latestCase?.id ?? null;
        if (!caseId) {
          const started = await mobileApi.startKyc(userId, "L1");
          caseId = started.case.id;
        }
        if (caseId) {
          const idUri = await kvGet("kyc.idUri");
          const idNumber = await kvGet("kyc.idNumber");
          if (!idUri || !idNumber) {
            throw new Error("Take a photo of your ID and enter the ID number first");
          }
          const country = await loadCountry();
          const photo = await imageDataUrl(idUri);
          const docTypes = country === "NG" ? ["NIN", "GOV_ID"] : ["GHANA_CARD"];
          for (const docType of docTypes) {
            await mobileApi.submitKycDoc({
              userId,
              caseId,
              docType,
              storageKey: photo,
              idNumber,
            });
          }
          await mobileApi.submitKycLiveness({
            userId,
            caseId,
            selfieStorageKey: await imageDataUrl(uri),
          });
          await mobileApi.submitKycForReview(userId, caseId);
        }
      }
      router.replace("/kyc-pending");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.kyc.selfie.failed"));
      setPhase("captured");
    }
  }

  return (
    <Screen>
      <Header title={t("mobile.kyc.selfie.step")} onBack={() => router.back()} />
      <ProgressBar pct={phase === "uploading" ? 100 : 90} />
      <View style={styles.center}>
        <Text style={styles.h2}>{t("mobile.kyc.selfie.title")}</Text>
        <Muted>{t("mobile.kyc.selfie.lead")}</Muted>
        <CameraCapture
          key={uri ?? "selfie-cam"}
          facing="front"
          allowGallery={false}
          style={styles.selfie}
          onCaptured={(next) => {
            setUri(next);
            setPhase("captured");
          }}
        />
        <View style={styles.chips}>
          <Pill label={t("mobile.kyc.selfie.light")} active />
          <Pill label={t("mobile.kyc.selfie.centred")} active />
          <Pill label="Turn left" />
        </View>
        {phase === "uploading" ? <Muted>{t("mobile.kyc.selfie.uploading")}</Muted> : null}
      </View>
      {phase === "captured" ? (
        <>
          <PrimaryButton label={t("mobile.kyc.selfie.submit")} onPress={() => void submit()} />
          <Button
            label={t("mobile.kyc.selfie.retake")}
            variant="ghost"
            block
            onPress={() => {
              setUri(null);
              setPhase("ready");
            }}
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
    maxWidth: 320,
    borderRadius: radius.lg,
    overflow: "hidden",
    marginVertical: spacing.md,
  },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" },
});
