import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { VirtualCard } from "@/lib/VirtualCard";
import { PinConfirmSheet } from "@/lib/pin";
import {
  ErrorText,
  Field,
  Header,
  Muted,
  Pill,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

export default function CardCreateScreen() {
  const [brand, setBrand] = useState<"Visa" | "Mastercard">("Visa");
  const [skin, setSkin] = useState<"Cobalt" | "Ink" | "Lime">("Cobalt");
  const [name, setName] = useState("Subscriptions");
  const [fund, setFund] = useState("20");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const total = (Number(fund) || 0) + 2;

  async function create(_pin: string) {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setPinOpen(false);
    setError(null);
    try {
      const issued = await mobileApi.issueCard(userId);
      const amount = Number(fund) || 0;
      if (amount > 0) {
        await mobileApi.topUpCard({
          userId,
          cardId: issued.card.id,
          amountMinor: String(Math.round(amount * 100)),
          pin: _pin,
          idempotencyKey: `m-cc-fund-${Date.now()}`,
        });
      }
      router.replace({
        pathname: "/success",
        params: {
          title: "Card created",
          body: `${brand} ${name} ····${issued.card.last4} funded with $${fund} · ${skin}`,
          receipt: `/cards`,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title="New card" onBack={() => router.back()} />
      <VirtualCard last4="4242" holder={name.toUpperCase()} balanceLabel={brand} />
      <View style={styles.row}>
        {(["Visa", "Mastercard"] as const).map((b) => (
          <Pressable
            key={b}
            style={[styles.choice, brand === b && styles.choiceOn]}
            onPress={() => setBrand(b)}
          >
            <Text style={styles.choiceT}>{b}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.chips}>
        {(["Cobalt", "Ink", "Lime"] as const).map((s) => (
          <Pill key={s} label={s} active={skin === s} onPress={() => setSkin(s)} />
        ))}
      </View>
      <Field value={name} onChangeText={setName} placeholder="Card name" />
      <Field
        value={fund}
        onChangeText={setFund}
        keyboardType="decimal-pad"
        placeholder="First funding"
      />
      <Muted>Creation fee $2.00</Muted>
      <PrimaryButton
        label={`Create for $${total.toFixed(2)}`}
        busy={busy}
        onPress={() => setPinOpen(true)}
      />
      <ErrorText>{error}</ErrorText>
      <PinConfirmSheet
        visible={pinOpen}
        title="Confirm with PIN"
        subtitle={`Create ${brand} card`}
        onCancel={() => setPinOpen(false)}
        onConfirm={(pin) => void create(pin)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  choice: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 14,
    alignItems: "center",
  },
  choiceOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  choiceT: { fontWeight: "700", fontFamily: fonts.textBold, color: colors.ink },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
