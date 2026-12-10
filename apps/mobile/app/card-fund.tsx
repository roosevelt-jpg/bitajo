import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { PinConfirmSheet, Keypad } from "@/lib/pin";
import {
  ErrorText,
  Header,
  Muted,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function CardFundScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [amount, setAmount] = useState("50");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const fee = 0.5;
  const total = (Number(amount) || 0) + fee;

  async function fund(pin: string) {
    const userId = getUserId();
    if (!userId || !id) {
      setError("Pick a card first");
      setPinOpen(false);
      return;
    }
    setBusy(true);
    setPinOpen(false);
    setError(null);
    try {
      await mobileApi.topUpCard({
        userId,
        cardId: id,
        amountMinor: String(Math.round(Number(amount) * 100)),
        pin,
        idempotencyKey: `m-cf-${Date.now()}`,
      });
      router.replace({
        pathname: "/success",
        params: {
          title: "Card funded",
          body: `$${amount} added · fee $${fee.toFixed(2)}`,
          receipt: "/cards",
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fund failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title="Fund card" onBack={() => router.back()} />
      <Text style={styles.big}>${amount || "0"}</Text>
      <Muted>From USDT</Muted>
      <Muted>{`Fee $${fee.toFixed(2)} · Total ${total.toFixed(2)} USDT`}</Muted>
      <Keypad
        onDigit={(d) => setAmount((a) => (a === "0" ? d : a + d).slice(0, 8))}
        onDelete={() => setAmount((a) => a.slice(0, -1) || "0")}
      />
      <PrimaryButton
        label={`Fund $${amount || "0"}`}
        busy={busy}
        onPress={() => setPinOpen(true)}
      />
      <ErrorText>{error}</ErrorText>
      <PinConfirmSheet
        visible={pinOpen}
        title="Confirm with PIN"
        subtitle={`Fund card $${amount}`}
        onCancel={() => setPinOpen(false)}
        onConfirm={(pin) => void fund(pin)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  big: {
    textAlign: "center",
    fontSize: 40,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    marginTop: spacing.lg,
  },
});
