import { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { BrandTitle, ErrorText, PrimaryButton } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

export default function HomeTab() {
  const [balances, setBalances] = useState<
    Array<{ assetCode: string; available: number; isForeignFiat?: boolean }>
  >([]);
  const [homeFiat, setHomeFiat] = useState("NGN");
  const [foreignFiat, setForeignFiat] = useState("GHS");
  const [crossHold, setCrossHold] = useState(false);
  const [country, setCountry] = useState("NG");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const id = getUserId();
    if (!id) {
      router.replace("/login");
      return;
    }
    try {
      const data = await mobileApi.balances(id);
      setBalances(data.balances);
      setHomeFiat(data.homeFiat);
      setForeignFiat(data.foreignFiat);
      setCrossHold(data.crossHoldEnabled);
      setCountry(data.countryCode);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    }
  }, []);

  async function enableCrossHold() {
    const id = getUserId();
    if (!id) return;
    setBusy(true);
    try {
      const data = await mobileApi.enableCrossHold(id);
      setBalances(data.balances);
      setCrossHold(data.crossHoldEnabled);
      setHomeFiat(data.homeFiat);
      setForeignFiat(data.foreignFiat);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cross-hold failed");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const primary = balances.find((b) => b.assetCode === homeFiat) ?? balances[0];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.shell}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.mint}
          onRefresh={() => {
            setRefreshing(true);
            void refresh().finally(() => setRefreshing(false));
          }}
        />
      }
    >
      <BrandTitle
        subtitle={`${country} · home ${homeFiat}${crossHold ? ` · hold ${foreignFiat}` : ""}`}
      />
      <Text style={styles.label}>Available</Text>
      <Text style={styles.balance}>
        {primary
          ? `${primary.available.toLocaleString(undefined, {
              minimumFractionDigits: 2,
            })} ${primary.assetCode}`
          : "—"}
      </Text>
      {balances.map((b) => (
        <View key={b.assetCode} style={styles.row}>
          <Text style={styles.rowText}>
            {b.assetCode}
            {b.isForeignFiat ? " (cross-hold)" : ""}
          </Text>
          <Text style={styles.rowText}>
            {b.available.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </Text>
        </View>
      ))}
      <ErrorText>{error}</ErrorText>
      <View style={styles.actions}>
        {!crossHold ? (
          <PrimaryButton
            label={`Enable ${foreignFiat} cross-hold`}
            busy={busy}
            onPress={() => void enableCrossHold()}
          />
        ) : null}
        <PrimaryButton label="Add money" onPress={() => router.push("/deposit")} />
        <PrimaryButton label="Convert" onPress={() => router.push("/convert")} />
        <Pressable onPress={() => router.push("/history")}>
          <Text style={styles.link}>Transaction history</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shell: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 48 },
  label: { color: colors.muted },
  balance: {
    color: colors.text,
    fontSize: 36,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowText: { color: colors.text },
  actions: { marginTop: spacing.md, gap: spacing.md },
  link: { color: colors.mint, fontWeight: "600", textAlign: "center" },
});
