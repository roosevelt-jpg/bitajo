import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { unlockWithBiometrics } from "@/lib/biometrics";
import { establishSession } from "@/lib/session";
import { t } from "@/lib/content";
import {
  loadProfile,
  profileDisplayName,
  profileInitials,
  type UserProfile,
} from "@/lib/profile";
import { Avatar, Button, Muted, Screen, Title } from "@/lib/ui";
import { PinPad } from "@/lib/pin";
import { colors, fonts, spacing } from "@/lib/theme";

export default function PinUnlockScreen() {
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    void loadProfile().then(setProfile);
  }, []);

  function onPin(_pin: string) {
    setError(null);
    router.replace("/(tabs)");
  }

  async function faceId() {
    const unlocked = await unlockWithBiometrics();
    if (!unlocked) {
      setError(t("mobile.security.bio.failed"));
      return;
    }
    await establishSession({
      accessToken: unlocked.accessToken,
      userId: unlocked.userId,
    });
    router.replace("/(tabs)");
  }

  const name = profile ? profileDisplayName(profile) : "";
  const title = t("mobile.pinUnlock.title", {
    namePart: name ? t("mobile.pinUnlock.namePart", { name }) : "",
  });

  return (
    <Screen>
      <View style={styles.hero}>
        <Avatar initials={profile ? profileInitials(profile) : "?"} size={72} />
        <Title>{title}</Title>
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
