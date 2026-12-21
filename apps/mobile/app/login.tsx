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
import {
  finishGoogleSignIn,
  isGoogleSignInConfigured,
  useGoogleAuthRequest,
} from "@/lib/google-auth";
import { enableBiometricUnlock, biometricsAvailable } from "@/lib/biometrics";
import { registerForPushNotificationsAsync } from "@/lib/push";
import { getDeviceFingerprint } from "@/lib/device";
import { t } from "@/lib/content";
import { takePairIntent } from "@/lib/pair-intent";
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const googleOn = isGoogleSignInConfigured();
  const [googleRequest, , promptGoogle] = useGoogleAuthRequest();

  async function afterFirebase(idToken: string, refreshToken: string) {
    const deviceFingerprint = await getDeviceFingerprint();
    const linked = await mobileApi.ensureFirebaseUser({
      idToken,
      deviceFingerprint,
      platform: "expo",
    });
    await establishSession({
      accessToken: idToken,
      refreshToken,
      userId: linked.userId,
    });
    const pair = takePairIntent();
    if (pair) {
      await mobileApi.completePairing({
        id: pair.id,
        secret: pair.secret,
        userId: linked.userId,
        idToken,
        refreshToken,
      });
    }
    const bio = await biometricsAvailable();
    if (bio.hardware && bio.enrolled) await enableBiometricUnlock();
    const push = await registerForPushNotificationsAsync();
    if (push.token) setNote("Push on");
    router.replace("/(tabs)");
  }

  async function onLogin() {
    setBusy(true);
    setError(null);
    try {
      if (!isFirebaseAuthEnabled()) {
        throw new Error(firebaseAuthConfigError());
      }
      const firebase = await signInWithPassword({
        email: email.trim(),
        password,
      });
      await afterFirebase(firebase.idToken, firebase.refreshToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    setBusy(true);
    setError(null);
    try {
      if (!googleOn || !googleRequest) {
        throw new Error("Google sign-in is not configured");
      }
      const res = await promptGoogle();
      if (res?.type !== "success") return;
      const idToken =
        (res.params as { id_token?: string }).id_token ??
        (res as { authentication?: { idToken?: string } }).authentication?.idToken;
      if (!idToken) throw new Error("Google did not return an ID token");
      const firebase = await finishGoogleSignIn(idToken);
      try {
        await afterFirebase(firebase.idToken, firebase.refreshToken);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Login failed";
        if (/phone and countryCode/i.test(message)) {
          router.push("/signup");
          setError("Finish signup with phone OTP for new Google accounts");
          return;
        }
        throw err;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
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
      <ErrorText>{error}</ErrorText>
      <OkText>{note}</OkText>
      <PrimaryButton
        label={t("mobile.login.submit")}
        busy={busy}
        onPress={() => void onLogin()}
      />
      {googleOn ? (
        <GhostButton label="Continue with Google" onPress={() => void onGoogle()} />
      ) : null}
      <GhostButton
        label={t("mobile.login.create")}
        onPress={() => router.push("/signup")}
      />
      <View />
    </Screen>
  );
}
