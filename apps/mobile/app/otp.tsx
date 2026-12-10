import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Keypad, PinDots } from "@/lib/pin";
import { Header, Muted, ProgressBar, Screen, Title } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function OtpScreen() {
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const [code, setCode] = useState("");
  const [secs, setSecs] = useState(42);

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
      <Title>Enter the code</Title>
      <Muted>{`Sent by SMS to ${phone ?? "+234 803 123 4567"}`}</Muted>
      <PinDots filled={code.length} />
      <Text style={styles.resend}>
        {secs > 0 ? `Resend code in 0:${String(secs).padStart(2, "0")}` : "Resend code"}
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
