import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Field, Header, Muted, OkText, PrimaryButton, Screen, Title } from "@/lib/ui";
import { colors, radius, spacing } from "@/lib/theme";

export default function ForgotScreen() {
  const [email, setEmail] = useState("ada@example.com");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  function send() {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setSent(true);
    }, 400);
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
      <PrimaryButton label={t("mobile.forgot.send")} busy={busy} onPress={send} />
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
