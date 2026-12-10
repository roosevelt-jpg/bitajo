import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { establishSession, userIdFromToken } from "@/lib/session";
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
  const [country, setCountry] = useState<LaunchCountry>("NG");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSignup() {
    setBusy(true);
    setError(null);
    try {
      const deviceFingerprint = await getDeviceFingerprint();
      await saveCountry(country);
      const session = await mobileApi.signup({
        email: email.trim(),
        phone: phone.trim(),
        password,
        countryCode: country,
        deviceFingerprint,
      });
      const id = userIdFromToken(session.accessToken);
      if (!id) throw new Error("Invalid token");
      await establishSession({
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
        userId: id,
      });
      router.replace({
        pathname: "/otp",
        params: { phone: phone.trim() || undefined },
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
        {(["NG", "GH"] as LaunchCountry[]).map((c) => (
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
        onChangeText={setPhone}
      />
      <Field
        secureTextEntry
        placeholder={t("mobile.signup.password")}
        value={password}
        onChangeText={setPassword}
      />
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
