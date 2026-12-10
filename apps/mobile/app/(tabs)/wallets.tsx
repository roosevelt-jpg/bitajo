import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { ErrorText, Muted, Title } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function WalletsTab() {
  const [balances, setBalances] = useState<
    Array<{ assetCode: string; available: number; isForeignFiat?: boolean }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const id = getUserId();
    if (!id) {
      router.replace("/login");
      return;
    }
    try {
      const data = await mobileApi.balances(id);
      setBalances(data.balances);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <Title>{t("mobile.wallets.title")}</Title>
      <Muted>{t("mobile.wallets.markets")}</Muted>
      <ErrorText>{error}</ErrorText>
      {balances.map((b) => (
        <Pressable
          key={b.assetCode}
          style={styles.row}
          onPress={() => router.push("/convert")}
        >
          <View>
            <Text style={styles.code}>
              {b.assetCode}
              {b.isForeignFiat ? " · cross-hold" : ""}
            </Text>
          </View>
          <Text style={styles.amt}>
            {b.available.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </Text>
        </Pressable>
      ))}
      <Pressable style={styles.link} onPress={() => router.push("/deposit")}>
        <Text style={styles.linkText}>{t("mobile.home.add")}</Text>
      </Pressable>
      <Pressable style={styles.link} onPress={() => router.push("/usd")}>
        <Text style={styles.linkText}>USD account</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shell: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 48 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  code: { color: colors.ink, fontWeight: "600", fontFamily: fonts.textSemi },
  amt: {
    color: colors.ink,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    fontFamily: fonts.displaySemi,
  },
  link: {
    marginTop: spacing.sm,
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  linkText: { color: colors.brand, fontWeight: "600", fontFamily: fonts.textSemi },
});
