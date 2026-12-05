import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { establishSession, userIdFromToken } from "@/lib/session";
import { enableBiometricUnlock, biometricsAvailable } from "@/lib/biometrics";
import { registerForPushNotificationsAsync } from "@/lib/push";
import { getDeviceFingerprint } from "@/lib/device";
import {
  BrandTitle,
  ErrorText,
  Field,
  GhostButton,
  OkText,
  PrimaryButton,
  Screen,
} from "@/lib/ui";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function onLogin() {
    setBusy(true);
    setError(null);
    try {
      const deviceFingerprint = await getDeviceFingerprint();
      const session = await mobileApi.login(
        email.trim(),
        password,
        deviceFingerprint,
        totp.trim() || undefined,
      );
      const id = userIdFromToken(session.accessToken);
      if (!id) throw new Error("Invalid token");
      await establishSession({
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
        userId: id,
      });
      const bio = await biometricsAvailable();
      if (bio.hardware && bio.enrolled) await enableBiometricUnlock();
      const push = await registerForPushNotificationsAsync();
      if (push.token) setNote("Push notifications enabled");
      if (session.withdrawCoolDownHours) {
        setNote(`New device cool-down: ${session.withdrawCoolDownHours}h`);
      }
      router.replace("/(tabs)");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <BrandTitle subtitle="Ghana + Nigeria wallet" />
      <Field
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
      />
      <Field
        secureTextEntry
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
      />
      <Field
        keyboardType="number-pad"
        placeholder="TOTP (if enabled / new device)"
        value={totp}
        onChangeText={setTotp}
      />
      <ErrorText>{error}</ErrorText>
      <OkText>{note}</OkText>
      <PrimaryButton label="Sign in" busy={busy} onPress={() => void onLogin()} />
      <GhostButton label="Create account" onPress={() => router.push("/signup")} />
      <View />
    </Screen>
  );
}
