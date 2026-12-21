import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { establishSession } from "@/lib/session";
import {
  firebaseAuthConfigError,
  isFirebaseAuthEnabled,
  signUpWithPassword,
} from "@/lib/firebase";
import {
  finishGoogleSignIn,
  isGoogleSignInConfigured,
  useGoogleAuthRequest,
} from "@/lib/google-auth";
import { getDeviceFingerprint } from "@/lib/device";
import { takePairIntent } from "@/lib/pair-intent";
import { saveCountry, type LaunchCountry } from "@/lib/country";
import { t } from "@/lib/content";
import {
  BrandTitle,
  ErrorText,
  Field,
  GhostButton,
  Header,
  OkText,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

export default function SignupScreen() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [phoneClaimToken, setPhoneClaimToken] = useState<string | null>(null);
  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [country, setCountry] = useState<LaunchCountry>("GH");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const googleOn = isGoogleSignInConfigured();
  const [googleRequest, , promptGoogle] = useGoogleAuthRequest();

  async function sendOtp() {
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.sendPhoneOtp({
        phone: phone.trim(),
        email: email.trim() || undefined,
      });
      setOtpPreview(res.otpPreview ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP failed");
    } finally {
      setBusy(false);
    }
  }

  async function confirmOtp() {
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.confirmPhoneOtp({
        phone: phone.trim(),
        otp,
      });
      setPhoneClaimToken(res.phoneClaimToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP failed");
    } finally {
      setBusy(false);
    }
  }

  async function linkSession(
    idToken: string,
    refreshToken: string,
    opts?: { phone?: string; countryCode?: LaunchCountry; phoneClaimToken?: string },
  ) {
    const deviceFingerprint = await getDeviceFingerprint();
    const linked = await mobileApi.ensureFirebaseUser({
      idToken,
      deviceFingerprint,
      phone: opts?.phone,
      countryCode: opts?.countryCode,
      phoneClaimToken: opts?.phoneClaimToken,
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
    return linked;
  }

  async function onSignup() {
    setBusy(true);
    setError(null);
    try {
      if (!isFirebaseAuthEnabled()) throw new Error(firebaseAuthConfigError());
      if (!phoneClaimToken) throw new Error("Verify your phone with OTP first");
      await saveCountry(country);
      const firebase = await signUpWithPassword({
        email: email.trim(),
        password,
      });
      try {
        await mobileApi.requestEmailVerification(firebase.idToken);
      } catch {
        /* continue */
      }
      await linkSession(firebase.idToken, firebase.refreshToken, {
        phone: phone.trim(),
        countryCode: country,
        phoneClaimToken,
      });
      router.replace({ pathname: "/otp", params: { email: email.trim() } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    setBusy(true);
    setError(null);
    try {
      if (!googleOn) throw new Error("Google sign-in is not configured");
      if (!phoneClaimToken) throw new Error("Verify your phone with OTP first");
      const result = await googlePromptAsyncSafe();
      if (!result) return;
      await saveCountry(country);
      const firebase = await finishGoogleSignIn(result);
      await linkSession(firebase.idToken, firebase.refreshToken, {
        phone: phone.trim(),
        countryCode: country,
        phoneClaimToken,
      });
      router.replace("/(tabs)");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  async function googlePromptAsyncSafe() {
    if (!googleRequest) throw new Error("Google auth not ready");
    const res = await promptGoogle();
    if (res?.type !== "success") return null;
    const idToken =
      (res.params as { id_token?: string }).id_token ??
      (res as { authentication?: { idToken?: string } }).authentication?.idToken;
    if (!idToken) throw new Error("Google did not return an ID token");
    return idToken;
  }

  return (
    <Screen>
      <Header title="" onBack={() => router.back()} />
      <BrandTitle />
      <Title>{t("mobile.signup.title")}</Title>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {(["GH", "NG"] as LaunchCountry[]).map((c) => (
          <Pressable
            key={c}
            onPress={() => setCountry(c)}
            style={{
              flex: 1,
              padding: 12,
              borderRadius: radius.sm,
              borderWidth: 1,
              borderColor: country === c ? colors.brand : colors.line,
              backgroundColor: country === c ? colors.brandSoft : colors.bg,
            }}
          >
            <Text style={{ color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600" }}>
              {c === "NG" ? t("mobile.signup.ng") : t("mobile.signup.gh")}
            </Text>
          </Pressable>
        ))}
      </View>
      <Field
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder={t("mobile.signup.email")}
        value={email}
        onChangeText={setEmail}
      />
      <Field
        keyboardType="phone-pad"
        placeholder={country === "NG" ? "+234…" : "+233…"}
        value={phone}
        onChangeText={(v) => {
          setPhone(v);
          setPhoneClaimToken(null);
        }}
      />
      <PrimaryButton label="Send phone OTP" busy={busy} onPress={() => void sendOtp()} />
      {otpPreview ? <OkText>{`Dev OTP ${otpPreview}`}</OkText> : null}
      <Field
        keyboardType="number-pad"
        placeholder="Phone OTP"
        value={otp}
        onChangeText={setOtp}
      />
      <GhostButton label="Verify phone" onPress={() => void confirmOtp()} />
      {phoneClaimToken ? <OkText>Phone verified</OkText> : null}
      <Field
        secureTextEntry
        placeholder={t("mobile.signup.password")}
        value={password}
        onChangeText={setPassword}
      />
      <ErrorText>{error}</ErrorText>
      <PrimaryButton
        label={t("mobile.signup.continue")}
        busy={busy}
        onPress={() => void onSignup()}
      />
      {googleOn ? (
        <GhostButton label="Continue with Google" onPress={() => void onGoogle()} />
      ) : null}
      <GhostButton
        label={t("mobile.welcome.login")}
        onPress={() => router.replace("/login")}
      />
    </Screen>
  );
}
