import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getAssetMeta } from "@/lib/assets";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { Icon } from "@/lib/Icon";
import {
  EmptyState,
  ErrorText,
  IconButton,
  ListItem,
  Muted,
  Pill,
  SkeletonList,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

const FIAT = new Set(["NGN", "GHS", "USD"]);

export default function WalletsTab() {
  const [balances, setBalances] = useState<
    Array<{ assetCode: string; available: number; isForeignFiat?: boolean }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seg, setSeg] = useState<"assets" | "fiat" | "savings">("assets");

  const refresh = useCallback(async () => {
    const id = getUserId();
    if (!id) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    try {
      const data = await mobileApi.balances(id);
      setBalances(data.balances);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.wallets.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const fiatBalances = useMemo(
    () => balances.filter((b) => FIAT.has(b.assetCode) || b.isForeignFiat),
    [balances],
  );
  const cryptoBalances = useMemo(
    () => balances.filter((b) => !FIAT.has(b.assetCode) && !b.isForeignFiat),
    [balances],
  );
  const total = balances.reduce((s, b) => s + b.available, 0);
  const cryptoTotal = cryptoBalances.reduce((s, b) => s + b.available, 0);
  const usdBal = balances.find((b) => b.assetCode === "USD" || b.assetCode === "USDT");
  const ngnBal = balances.find((b) => b.assetCode === "NGN");

  const list =
    seg === "fiat" ? fiatBalances : seg === "assets" ? cryptoBalances.length ? cryptoBalances : balances : [];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.shell}>
      <View style={styles.head}>
        <Text style={styles.title}>{t("mobile.wallets.title")}</Text>
        <IconButton name="plus" onPress={() => router.push("/add-money")} accessibilityLabel="Add" />
      </View>

      <View style={styles.total}>
        <Muted>{t("mobile.wallets.total")}</Muted>
        <Text style={styles.totalAmt}>
          {total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </Text>
        <View style={styles.split}>
          <View>
            <Muted>{t("mobile.wallets.crypto")}</Muted>
            <Text style={styles.splitAmt}>
              {cryptoTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </Text>
          </View>
          <View>
            <Muted>{t("mobile.wallets.usd")}</Muted>
            <Text style={styles.splitAmt}>
              {(usdBal?.available ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </Text>
          </View>
          <View>
            <Muted>{t("mobile.wallets.naira")}</Muted>
            <Text style={styles.splitAmt}>
              {(ngnBal?.available ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.seg}>
        {(
          [
            { id: "assets" as const, key: "mobile.wallets.seg.assets" },
            { id: "fiat" as const, key: "mobile.wallets.seg.fiat" },
            { id: "savings" as const, key: "mobile.wallets.seg.savings" },
          ] as const
        ).map((s) => (
          <Pill
            key={s.id}
            label={t(s.key)}
            active={seg === s.id}
            onPress={() => setSeg(s.id)}
          />
        ))}
      </View>
      <ErrorText>{error}</ErrorText>
      {loading ? <SkeletonList rows={4} /> : null}

      {!loading && seg === "savings" ? (
        <Pressable style={styles.link} onPress={() => router.push("/savings")}>
          <Text style={styles.linkText}>{t("mobile.wallets.openSavings")}</Text>
        </Pressable>
      ) : null}

      {!loading && seg !== "savings"
        ? list.map((b) => {
            const meta = getAssetMeta(b.assetCode);
            return (
              <ListItem
                key={b.assetCode}
                icon={
                  <View style={[styles.coin, { backgroundColor: meta.color + "22" }]}>
                    <Text style={[styles.mark, { color: meta.color }]}>{meta.mark}</Text>
                  </View>
                }
                title={meta.name}
                subtitle={`${b.available.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${b.assetCode}`}
                right={<Icon name="right" color={colors.muted} size={16} />}
                onPress={() =>
                  router.push(
                    b.assetCode === "USD" || b.assetCode === "USDT"
                      ? "/usd"
                      : b.assetCode === "NGN"
                        ? "/deposit"
                        : `/asset/${b.assetCode}`,
                  )
                }
              />
            );
          })
        : null}

      {!loading && seg !== "savings" && list.length === 0 ? (
        <EmptyState
          icon="wallet"
          title={t("mobile.wallets.empty")}
          actionLabel={t("mobile.home.add")}
          onAction={() => router.push("/add-money")}
        />
      ) : null}

      <Pressable style={styles.link} onPress={() => router.push("/markets")}>
        <Text style={styles.linkText}>{t("mobile.wallets.markets")}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shell: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 48 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
  },
  total: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
  },
  totalAmt: {
    fontSize: 34,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    letterSpacing: -1,
  },
  split: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  splitAmt: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold },
  seg: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 4 },
  coin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  mark: { fontWeight: "800", fontFamily: fonts.displayExtra, color: colors.ink },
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
