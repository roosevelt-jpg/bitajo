import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { establishSession } from "@/lib/session";
import {
  firebaseAuthConfigError,
  isFirebaseAuthEnabled,
  signInWithPassword,
} from "@/lib/firebase";
import { enableBiometricUnlock, biometricsAvailable } from "@/lib/biometrics";
import { registerForPushNotificationsAsync } from "@/lib/push";
import { getDeviceFingerprint } from "@/lib/device";
import { t } from "@/lib/content";
import {
  BrandTitle,
  ErrorText,
  Field,
  GhostButton,
  OkText,
  PrimaryButton,
  Screen,
  Title,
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
      if (!isFirebaseAuthEnabled()) {
        throw new Error(firebaseAuthConfigError());
      }
      const deviceFingerprint = await getDeviceFingerprint();
      const firebase = await signInWithPassword({
        email: email.trim(),
        password,
      });
      const linked = await mobileApi.ensureFirebaseUser({
        idToken: firebase.idToken,
        deviceFingerprint,
        platform: "expo",
      });
      await establishSession({
        accessToken: firebase.idToken,
        refreshToken: firebase.refreshToken,
        userId: linked.userId,
      });
      const bio = await biometricsAvailable();
      if (bio.hardware && bio.enrolled) await enableBiometricUnlock();
      const push = await registerForPushNotificationsAsync();
      if (push.token) setNote("Push notifications enabled");
      router.replace("/(tabs)");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <BrandTitle />
      <Title>{t("mobile.login.title")}</Title>
      <Field
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder={t("mobile.login.email")}
        value={email}
        onChangeText={setEmail}
      />
      <Field
        secureTextEntry
        placeholder={t("mobile.login.password")}
        value={password}
        onChangeText={setPassword}
      />
      <GhostButton label={t("mobile.login.forgot")} onPress={() => router.push("/forgot")} />
      <Field
        keyboardType="number-pad"
        placeholder={t("mobile.login.totp")}
        value={totp}
        onChangeText={setTotp}
      />
      <ErrorText>{error}</ErrorText>
      <OkText>{note}</OkText>
      <PrimaryButton
        label={t("mobile.login.submit")}
        busy={busy}
        onPress={() => void onLogin()}
      />
      <GhostButton
        label={t("mobile.login.create")}
        onPress={() => router.push("/signup")}
      />
      <View />
    </Screen>
  );
}
