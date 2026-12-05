import { useState } from "react";
import { Pressable, Text } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { establishSession, userIdFromToken } from "@/lib/session";
import { getDeviceFingerprint } from "@/lib/device";
import { saveCountry, type LaunchCountry } from "@/lib/country";
import {
  BrandTitle,
  ErrorText,
  Field,
  GhostButton,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors } from "@/lib/theme";

export default function SignupScreen() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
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
      router.replace("/(tabs)");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <BrandTitle subtitle="Launch markets: Nigeria & Ghana" />
      <Pressable
        onPress={() => setCountry("NG")}
        style={{
          padding: 10,
          borderColor: country === "NG" ? colors.mint : colors.border,
          borderWidth: 1,
          borderRadius: 8,
        }}
      >
        <Text style={{ color: colors.text }}>Nigeria (NGN · +234)</Text>
      </Pressable>
      <Pressable
        onPress={() => setCountry("GH")}
        style={{
          padding: 10,
          borderColor: country === "GH" ? colors.mint : colors.border,
          borderWidth: 1,
          borderRadius: 8,
        }}
      >
        <Text style={{ color: colors.text }}>Ghana (GHS · +233)</Text>
      </Pressable>
      <Field
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="Email"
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
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
      />
      <ErrorText>{error}</ErrorText>
      <PrimaryButton label="Create account" busy={busy} onPress={() => void onSignup()} />
      <GhostButton label="Already have an account" onPress={() => router.back()} />
    </Screen>
  );
}
