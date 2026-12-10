import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { Icon } from "@/lib/Icon";
import {
  ErrorText,
  Header,
  Muted,
  Pill,
  PrimaryButton,
  ProgressBar,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function KycSelfieScreen() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function capture() {
    const userId = getUserId();
    setBusy(true);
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
      setError(err instanceof Error ? err.message : "Capture failed");
      router.replace("/kyc-pending");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title="Step 3 of 3" onBack={() => router.back()} />
      <ProgressBar pct={100} />
      <View style={styles.center}>
        <Text style={styles.h2}>Take a selfie</Text>
        <Muted>Slowly turn your head left, then right.</Muted>
        <View style={styles.selfie}>
          <Icon name="user" size={64} color={colors.muted} />
        </View>
        <View style={styles.chips}>
          <Pill label="Good light" active />
          <Pill label="Face centred" active />
        </View>
      </View>
      <PrimaryButton label="Capture" busy={busy} onPress={() => void capture()} />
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
    width: 240,
    height: 290,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: spacing.md,
  },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" },
});
