import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { MARKET_ASSETS } from "@/lib/assets";
import { t } from "@/lib/content";
import { Field, Header, ListItem, Pill, Screen } from "@/lib/ui";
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

  const rows = useMemo(() => {
    let list = MARKET_ASSETS;
    if (filter === "Gainers") list = list.filter((a) => a.changePct > 0);
    if (filter === "Stablecoins") list = list.filter((a) => a.symbol === "USDT" || a.symbol === "USDC");
    if (filter === "Watchlist") list = list.filter((a) => a.balance > 0);
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      list = list.filter(
        (a) => a.symbol.toLowerCase().includes(needle) || a.name.toLowerCase().includes(needle),
      );
    }
    return list;
  }, [q, filter]);

  return (
    <Screen>
      <Header title={t("mobile.markets.title")} onBack={() => router.back()} />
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
        const up = a.changePct > 0;
        const down = a.changePct < 0;
        return (
          <ListItem
            key={a.symbol}
            icon={
              <View style={[styles.coin, { backgroundColor: a.color + "22" }]}>
                <Text style={[styles.mark, { color: a.color }]}>{a.mark}</Text>
              </View>
            }
            title={a.symbol}
            subtitle={t("mobile.markets.sellRate")}
            right={
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.price}>
                  ₦{(a.priceUsd * 1585).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </Text>
                <Text
                  style={{
                    color: up ? colors.up : down ? colors.down : colors.muted,
                    fontFamily: fonts.textSemi,
                    fontSize: 12,
                  }}
                >
                  {up ? "+" : ""}
                  {a.changePct.toFixed(1)}%
                </Text>
              </View>
            }
            onPress={() => router.push(`/asset/${a.symbol}`)}
          />
        );
      })}
      <Text style={styles.note}>{t("mobile.markets.note")}</Text>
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
  mark: { fontWeight: "800", fontFamily: fonts.displaySemi },
  price: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold },
  note: { color: colors.muted, fontFamily: fonts.text, marginTop: spacing.sm, fontSize: 12 },
});
