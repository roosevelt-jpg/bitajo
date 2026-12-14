import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { CardNetworkLogo } from "@/lib/CardNetworkLogo";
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
import { colors, radius } from "@/lib/theme";

export default function CardCreateScreen() {
  const [brand, setBrand] = useState<"Visa" | "Mastercard">("Visa");
  const [skin, setSkin] = useState<"Aurora" | "Cobalt" | "Metal" | "Lime" | "Pearl">("Aurora");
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
          title: t("mobile.cards.create.success"),
          body: `${brand} ${name} ····${issued.card.last4} funded with $${fund} · ${skin}`,
          receipt: `/cards`,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.cards.create.failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title={t("mobile.cards.create.title")} onBack={() => router.back()} />
      <VirtualCard
        last4="4242"
        holder={name.toUpperCase()}
        balanceLabel={t("mobile.cards.virtual")}
        network={brand}
        theme={skin === "Metal" ? "metal" : skin === "Lime" ? "lime" : skin === "Pearl" ? "pearl" : skin === "Aurora" ? "aurora" : "cobalt"}
      />
      <View style={styles.row}>
        {(["Visa", "Mastercard"] as const).map((b) => (
          <Pressable
            key={b}
            style={[styles.choice, brand === b && styles.choiceOn]}
            onPress={() => setBrand(b)}
            accessibilityRole="button"
            accessibilityLabel={b}
            accessibilityState={{ selected: brand === b }}
          >
            <CardNetworkLogo
              network={b}
              height={b === "Mastercard" ? 28 : 20}
              color={b === "Visa" ? colors.ink : colors.onBrand}
            />
          </Pressable>
        ))}
      </View>
      <View style={styles.chips}>
        {(["Aurora", "Cobalt", "Metal", "Lime", "Pearl"] as const).map((s) => (
          <Pill key={s} label={s} active={skin === s} onPress={() => setSkin(s)} />
        ))}
      </View>
      <Field
        value={name}
        onChangeText={setName}
        placeholder={t("mobile.cards.create.name")}
      />
      <Field
        value={fund}
        onChangeText={setFund}
        keyboardType="decimal-pad"
        placeholder={t("mobile.cards.create.fund")}
      />
      <Muted>{t("mobile.cards.create.fee")}</Muted>
      <PrimaryButton
        label={t("mobile.cards.create.cta", { total: total.toFixed(2) })}
        busy={busy}
        onPress={() => setPinOpen(true)}
      />
      <ErrorText>{error}</ErrorText>
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={t("mobile.cards.create.pinSub", { brand })}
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
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
