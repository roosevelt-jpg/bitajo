import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { t } from "@/lib/content";
import { Keypad } from "@/lib/pin";
import { Header, Muted, OtpInput, ProgressBar, Screen, Title } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function OtpScreen() {
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const [code, setCode] = useState("");
  const [secs, setSecs] = useState(42);
  const phoneLabel = phone ?? "+234 803 123 4567";

  useEffect(() => {
    const id = setInterval(() => setSecs((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (code.length === 6) router.replace("/create-pin");
  }, [code]);

  return (
    <Screen>
      <Header title="" onBack={() => router.back()} />
      <ProgressBar pct={35} />
      <Title>{t("mobile.otp.title")}</Title>
      <Muted>{t("mobile.otp.sent", { phone: phoneLabel })}</Muted>
      <OtpInput value={code} />
      <Text style={styles.resend}>
        {secs > 0
          ? t("mobile.otp.resendIn", { secs: String(secs).padStart(2, "0") })
          : t("mobile.otp.resend")}
      </Text>
      <View style={{ flex: 1 }} />
      <Keypad
        onDigit={(d) => setCode((c) => (c.length < 6 ? c + d : c))}
        onDelete={() => setCode((c) => c.slice(0, -1))}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  resend: {
    textAlign: "center",
    color: colors.muted,
    fontFamily: fonts.text,
    marginBottom: spacing.md,
  },
});
