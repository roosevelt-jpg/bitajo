import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi, setSession } from "@/lib/api";
import { firebaseEmailVerified, refreshFirebaseIdToken } from "@/lib/firebase";
import { loadSecureSession, saveSecureSession } from "@/lib/secure-session";
import { t } from "@/lib/content";
import { ErrorText, Header, Muted, PrimaryButton, ProgressBar, Screen, Title } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function OtpScreen() {
  const { email, mail } = useLocalSearchParams<{ email?: string; mail?: string }>();
  const [secs, setSecs] = useState(42);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    mail === "failed"
      ? "The confirmation email could not be sent. Tap Resend confirmation email."
      : null,
  );
  const [note, setNote] = useState<string | null>(null);
  const emailLabel = email?.trim() || "your email";

  useEffect(() => {
    const id = setInterval(() => setSecs((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  async function freshIdToken() {
    const saved = await loadSecureSession();
    if (!saved?.refreshToken) {
      throw new Error("Sign in again, then open the confirmation email.");
    }
    const next = await refreshFirebaseIdToken(saved.refreshToken);
    await saveSecureSession({
      accessToken: next.idToken,
      refreshToken: next.refreshToken,
      userId: saved.userId,
    });
    setSession(next.idToken, saved.userId, next.refreshToken);
    return next.idToken;
  }

  async function onConfirmed() {
    setBusy(true);
    setError(null);
    try {
      const idToken = await freshIdToken();
      if (!(await firebaseEmailVerified(idToken))) {
        throw new Error("This email is not confirmed yet. Open the confirmation email and tap Confirm email.");
      }
      router.replace("/create-pin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check this email");
    } finally {
      setBusy(false);
    }
  }

  async function onResend() {
    if (secs > 0 || busy) return;
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const idToken = await freshIdToken();
      const result = await mobileApi.requestEmailVerification(idToken);
      setNote(
        result.alreadyVerified
          ? "This email is already confirmed. You can continue."
          : "Confirmation email sent. Check your inbox and spam folder.",
      );
      setSecs(42);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the confirmation email");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title="" onBack={() => router.back()} />
      <ProgressBar pct={35} />
      <Title>{t("mobile.otp.title")}</Title>
      <Muted>{t("mobile.otp.sent", { email: emailLabel })}</Muted>
      {error ? <ErrorText>{error}</ErrorText> : null}
      {note ? <Text style={styles.note}>{note}</Text> : null}
      <PrimaryButton
        label={busy ? "Checking…" : t("mobile.otp.continue")}
        onPress={() => void onConfirmed()}
        disabled={busy}
      />
      <Pressable onPress={() => void onResend()} disabled={busy || secs > 0}>
        <Text style={styles.resend}>
          {secs > 0
            ? t("mobile.otp.resendIn", { secs: String(secs).padStart(2, "0") })
            : t("mobile.otp.resend")}
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  resend: {
    textAlign: "center",
    color: colors.muted,
    fontFamily: fonts.text,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  note: {
    color: colors.muted,
    fontFamily: fonts.text,
    marginBottom: spacing.md,
  },
});
