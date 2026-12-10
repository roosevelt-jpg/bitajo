import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { unlockWithBiometrics } from "@/lib/biometrics";
import { establishSession } from "@/lib/session";
import { t } from "@/lib/content";
import { Avatar, Button, Muted, Screen, Title } from "@/lib/ui";
import { PinPad } from "@/lib/pin";
import { colors, fonts, spacing } from "@/lib/theme";

export default function PinUnlockScreen() {
  const [error, setError] = useState<string | null>(null);

  function onPin(_pin: string) {
    // Local gate only — server re-checks on money actions.
    setError(null);
    router.replace("/(tabs)");
  }

  async function faceId() {
    const unlocked = await unlockWithBiometrics();
    if (!unlocked) {
      setError("Biometrics failed");
      return;
    }
    await establishSession({
      accessToken: unlocked.accessToken,
      userId: unlocked.userId,
    });
    router.replace("/(tabs)");
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <Avatar initials="AO" size={72} />
        <Title>{t("mobile.pinUnlock.title")}</Title>
        <Muted>{t("mobile.pinUnlock.lead")}</Muted>
      </View>
      <PinPad onComplete={onPin} />
      {error ? <Text style={styles.err}>{error}</Text> : null}
      <Button
        label={t("mobile.pinUnlock.face")}
        onPress={() => void faceId()}
        variant="ghost"
        block
        icon="user"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: spacing.sm, marginTop: 20 },
  err: { color: colors.down, textAlign: "center", fontFamily: fonts.text },
});
