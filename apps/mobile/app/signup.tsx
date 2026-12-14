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
import { getDeviceFingerprint } from "@/lib/device";
import { saveCountry, type LaunchCountry } from "@/lib/country";
import { t } from "@/lib/content";
import {
  BrandTitle,
  ErrorText,
  Field,
  GhostButton,
  Header,
  PrimaryButton,
  ProgressBar,
  Screen,
  Title,
} from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

export default function SignupScreen() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [referral, setReferral] = useState("");
  const [country, setCountry] = useState<LaunchCountry>("GH");
  const [mode, setMode] = useState<"email" | "phone">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSignup() {
    setBusy(true);
    setError(null);
    try {
      if (!isFirebaseAuthEnabled()) {
        throw new Error(firebaseAuthConfigError());
      }
      const deviceFingerprint = await getDeviceFingerprint();
      await saveCountry(country);
      const firebase = await signUpWithPassword({
        email: email.trim(),
        password,
      });
      let mailFailed = false;
      try {
        await mobileApi.requestEmailVerification(firebase.idToken);
      } catch {
        mailFailed = true;
      }
      const linked = await mobileApi.ensureFirebaseUser({
        idToken: firebase.idToken,
        deviceFingerprint,
        phone: phone.trim(),
        countryCode: country,
        platform: "expo",
      });
      await establishSession({
        accessToken: firebase.idToken,
        refreshToken: firebase.refreshToken,
        userId: linked.userId,
      });
      router.replace({
        pathname: "/otp",
        params: { email: email.trim(), mail: mailFailed ? "failed" : undefined },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title="" onBack={() => router.back()} />
      <ProgressBar pct={20} />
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
      <View style={{ flexDirection: "row", gap: 8 }}>
        {(["email", "phone"] as const).map((m) => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            style={{
              paddingVertical: 8,
              paddingHorizontal: 14,
              borderRadius: radius.pill,
              backgroundColor: mode === m ? colors.brandSoft : colors.surface,
            }}
          >
            <Text style={{ color: mode === m ? colors.brand : colors.ink, fontFamily: fonts.textSemi, fontWeight: "600" }}>
              {m === "email" ? "Email" : "Phone"}
            </Text>
          </Pressable>
        ))}
      </View>
      {mode === "phone" ? (
        <Field
          keyboardType="phone-pad"
          placeholder={country === "NG" ? "+234…" : "+233…"}
          value={phone}
          onChangeText={setPhone}
        />
      ) : null}
      <Field
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder={t("mobile.signup.email")}
        value={email}
        onChangeText={setEmail}
      />
      {mode === "email" ? (
        <Field
          keyboardType="phone-pad"
          placeholder={country === "NG" ? "+234…" : "+233…"}
          value={phone}
          onChangeText={setPhone}
        />
      ) : null}
      <Field
        secureTextEntry
        placeholder={t("mobile.signup.password")}
        value={password}
        onChangeText={setPassword}
      />
      {password ? (
        <View style={{ height: 8, borderRadius: 99, backgroundColor: colors.surface, overflow: "hidden" }}>
          <View
            style={{
              height: 8,
              width: `${Math.min(100, password.length * 8)}%`,
              backgroundColor: password.length >= 10 ? colors.lime : colors.warn,
            }}
          />
        </View>
      ) : null}
      <Field
        placeholder={t("mobile.signup.referral")}
        value={referral}
        onChangeText={setReferral}
      />
      <ErrorText>{error}</ErrorText>
      <PrimaryButton
        label={t("mobile.signup.continue")}
        busy={busy}
        onPress={() => void onSignup()}
      />
      <GhostButton
        label={t("mobile.welcome.login")}
        onPress={() => router.replace("/login")}
      />
    </Screen>
  );
}
