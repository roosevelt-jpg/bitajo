import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { PinConfirmSheet } from "@/lib/pin";
import { Field, Header, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const BOOKIES = ["Bet9ja", "SportyBet", "BetKing", "1xBet"] as const;

export default function BettingScreen() {
  const [bookie, setBookie] = useState<(typeof BOOKIES)[number]>("Bet9ja");
  const [userId, setUserId] = useState("ADAOKAFOR");
  const [amount, setAmount] = useState("5000");
  const [pinOpen, setPinOpen] = useState(false);
  const naira = Number(amount.replace(/,/g, "")) || 0;

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: "Wallet funded",
        body: `₦${naira.toLocaleString()} to ${bookie} · ${userId}`,
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title="Betting" onBack={() => router.back()} />
      <Muted>Platform</Muted>
      {BOOKIES.map((b) => (
        <Pressable
          key={b}
          style={[styles.choice, bookie === b && styles.choiceOn]}
          onPress={() => setBookie(b)}
        >
          <Text style={styles.choiceT}>{b}</Text>
        </Pressable>
      ))}
      <Field value={userId} onChangeText={setUserId} autoCapitalize="characters" placeholder="User ID" />
      <Field
        value={amount}
        onChangeText={setAmount}
        keyboardType="number-pad"
        placeholder="Amount"
      />
      <PrimaryButton
        label={`Fund ₦${naira.toLocaleString()}`}
        disabled={naira <= 0}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title="Confirm with PIN"
        subtitle={`Fund ${bookie} ₦${naira.toLocaleString()}`}
        onCancel={() => setPinOpen(false)}
        onConfirm={confirm}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  choice: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
  },
  choiceOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  choiceT: { color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600" },
});
