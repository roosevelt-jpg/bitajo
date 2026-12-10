import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { Icon } from "@/lib/Icon";
import {
  ErrorText,
  Field,
  Header,
  ListItem,
  Muted,
  OkText,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

export default function BillsScreen() {
  const [catalog, setCatalog] = useState<
    Array<{ billerId: string; name: string; category: string }>
  >([]);
  const [billerId, setBillerId] = useState("");
  const [accountRef, setAccountRef] = useState("");
  const [amount, setAmount] = useState("1000");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    try {
      const res = await mobileApi.billsCatalog(userId);
      setCatalog(res.billers);
      if (!billerId && res.billers[0]) setBillerId(res.billers[0].billerId);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Catalog failed");
    }
  }, [billerId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function pay() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const amountMinor = String(Math.round(Number(amount) * 100));
      const res = await mobileApi.payBill({
        userId,
        billerId,
        customerRef: accountRef,
        amountMinor,
        idempotencyKey: `m-bill-${Date.now()}`,
      });
      setMessage(`${res.payment.id} · ${res.payment.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title="Bills" onBack={() => router.back()} />
      <ListItem
        icon={
          <View style={styles.ic}>
            <Icon name="phone" color={colors.ink} />
          </View>
        }
        title="Airtime and data"
        subtitle="MTN, Airtel, Glo, 9mobile"
        right={<Icon name="right" color={colors.muted} size={16} />}
        onPress={() => router.push("/airtime")}
      />
      <ListItem
        icon={
          <View style={styles.ic}>
            <Icon name="bolt" color={colors.ink} />
          </View>
        }
        title="Electricity"
        subtitle="IKEDC, Eko, AEDC"
        right={<Icon name="right" color={colors.muted} size={16} />}
        onPress={() => router.push("/electricity")}
      />

      <Muted>Other billers</Muted>
      {catalog.slice(0, 8).map((b) => (
        <Pressable key={b.billerId} onPress={() => setBillerId(b.billerId)}>
          <Text
            style={{
              color: billerId === b.billerId ? colors.brand : colors.ink,
              paddingVertical: 10,
              fontWeight: billerId === b.billerId ? "700" : "500",
              fontFamily: fonts.textSemi,
            }}
          >
            {b.name} · {b.category}
          </Text>
        </Pressable>
      ))}
      <Field value={accountRef} onChangeText={setAccountRef} placeholder="Account / meter ref" />
      <Field keyboardType="decimal-pad" value={amount} onChangeText={setAmount} placeholder="Amount" />
      <PrimaryButton
        label="Pay bill"
        busy={busy}
        disabled={!billerId || !accountRef}
        onPress={() => void pay()}
      />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ic: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
});
