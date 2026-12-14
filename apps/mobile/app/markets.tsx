import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { ASSET_CATALOG } from "@/lib/assets";
import { t } from "@/lib/content";
import { formatUsdPrice, getRatesBoard, priceForSymbol, type RatesBoard } from "@/lib/rates";
import { getUserId } from "@/lib/session";
import { Field, Header, ListItem, Muted, Pill, Screen } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

const FILTERS = [
  { id: "All", key: "mobile.markets.filter.all" },
  { id: "Watchlist", key: "mobile.markets.filter.watchlist" },
  { id: "Gainers", key: "mobile.markets.filter.gainers" },
  { id: "Stablecoins", key: "mobile.markets.filter.stable" },
] as const;

export default function MarketsScreen() {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All");
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [board, setBoard] = useState<RatesBoard | null>(null);

  const refresh = useCallback(async () => {
    const [rates] = await Promise.all([
      getRatesBoard(true),
      (async () => {
        const userId = getUserId();
        if (!userId) return;
        try {
          const data = await mobileApi.balances(userId);
          const map: Record<string, number> = {};
          for (const b of data.balances) map[b.assetCode] = b.available;
          setBalances(map);
        } catch {
          // catalog still usable offline
        }
      })(),
    ]);
    setBoard(rates);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const rows = useMemo(() => {
    let list = ASSET_CATALOG.filter((a) =>
      ["BTC", "ETH", "USDT", "SOL", "BNB", "TRX", "USDC"].includes(a.symbol),
    );
    if (filter === "Stablecoins") {
      list = list.filter((a) => a.symbol === "USDT" || a.symbol === "USDC");
    }
    if (filter === "Watchlist") {
      list = list.filter((a) => (balances[a.symbol] ?? 0) > 0);
    }
    if (filter === "Gainers") {
      list = list.filter((a) => (priceForSymbol(board, a.symbol)?.changePct ?? 0) > 0);
    }
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      list = list.filter(
        (a) =>
          a.symbol.toLowerCase().includes(needle) ||
          a.name.toLowerCase().includes(needle),
      );
    }
    return list;
  }, [q, filter, balances, board]);

  return (
    <Screen>
      <Header title={t("mobile.markets.title")} onBack={() => router.back()} />
      <Muted>
        {board
          ? t("mobile.markets.note")
          : "Live market prices unavailable. CoinGecko did not return quotes."}
      </Muted>
      <Field
        value={q}
        onChangeText={setQ}
        placeholder={t("mobile.markets.search")}
        autoCapitalize="none"
      />
      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Pill
            key={f.id}
            label={t(f.key)}
            active={filter === f.id}
            onPress={() => setFilter(f.id)}
          />
        ))}
      </View>
      {rows.map((a) => {
        const bal = balances[a.symbol] ?? 0;
        const rate = priceForSymbol(board, a.symbol);
        return (
          <ListItem
            key={a.symbol}
            icon={
              <View style={[styles.coin, { backgroundColor: a.color + "22" }]}>
                <Text style={[styles.mark, { color: a.color }]}>{a.mark}</Text>
              </View>
            }
            title={a.symbol}
            subtitle={a.name}
            right={
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.price}>
                  {rate ? formatUsdPrice(rate.priceUsd) : t("mobile.markets.noPrice")}
                </Text>
                <Text style={styles.bal}>
                  {t("mobile.markets.balance", {
                    amount: bal.toLocaleString(undefined, { maximumFractionDigits: 6 }),
                    symbol: a.symbol,
                  })}
                </Text>
              </View>
            }
            onPress={() => router.push(`/asset/${a.symbol}`)}
          />
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  coin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  mark: { fontWeight: "800", fontFamily: fonts.displayExtra },
  price: { color: colors.ink, fontFamily: fonts.textSemi, fontSize: 13 },
  bal: { color: colors.muted, fontFamily: fonts.text, fontSize: 12 },
});
