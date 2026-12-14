import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import {
  firebaseAuthConfigError,
  isFirebaseAuthEnabled,
  sendFirebasePasswordReset,
} from "@/lib/firebase";
import { ErrorText, Field, Header, Muted, OkText, PrimaryButton, Screen, Title } from "@/lib/ui";
import { colors, radius, spacing } from "@/lib/theme";

export default function ForgotScreen() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      if (!isFirebaseAuthEnabled()) {
        throw new Error(firebaseAuthConfigError());
      }
      await sendFirebasePasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title="" onBack={() => router.back()} />
      <Title>{t("mobile.forgot.title")}</Title>
      <Muted>{t("mobile.forgot.lead")}</Muted>
      <Field
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder={t("mobile.login.email")}
      />
      <View style={styles.warn}>
        <Icon name="alert" color={colors.warn} size={16} />
        <Muted>{t("mobile.forgot.warn")}</Muted>
      </View>
      <ErrorText>{error}</ErrorText>
      <PrimaryButton label={t("mobile.forgot.send")} busy={busy} onPress={() => void send()} />
      <OkText>{sent ? t("mobile.forgot.sent") : null}</OkText>
      {sent ? (
        <PrimaryButton
          label={t("mobile.forgot.back")}
          onPress={() => router.replace("/login")}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  warn: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    backgroundColor: colors.warnSoft,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
});
