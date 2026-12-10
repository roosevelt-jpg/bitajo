import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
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
      <Title>Reset password</Title>
      <Muted>We'll send a code to your email.</Muted>
      <Field
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="Email"
      />
      <View style={styles.warn}>
        <Icon name="alert" color={colors.warn} size={16} />
        <Muted>Withdrawals pause for 24 hours after a reset.</Muted>
      </View>
      <PrimaryButton label="Send code" busy={busy} onPress={send} />
      <OkText>{sent ? "Check your inbox for a reset code." : null}</OkText>
      {sent ? (
        <PrimaryButton label="Back to sign in" onPress={() => router.replace("/login")} />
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
