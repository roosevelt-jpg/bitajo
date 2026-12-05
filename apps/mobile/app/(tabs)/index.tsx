import { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { BrandTitle, ErrorText, PrimaryButton } from "@/lib/ui";
import { colors, spacing } from "@/lib/theme";

export default function HomeTab() {
  const [balances, setBalances] = useState<
    Array<{ assetCode: string; available: number }>
  >([]);
  const [homeFiat, setHomeFiat] = useState("NGN");
  const [country, setCountry] = useState("NG");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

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
      setCountry(data.countryCode);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    }
  }, []);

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
      <BrandTitle subtitle={`${country} · home ${homeFiat}`} />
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
          <Text style={styles.rowText}>{b.assetCode}</Text>
          <Text style={styles.rowText}>
            {b.available.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </Text>
        </View>
      ))}
      <ErrorText>{error}</ErrorText>
      <View style={styles.actions}>
        <PrimaryButton label="Add money" onPress={() => router.push("/deposit")} />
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
