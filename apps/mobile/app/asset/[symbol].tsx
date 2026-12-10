import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getAssetMeta } from "@/lib/assets";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { Button, Header, IconButton, Muted, Panel, Screen } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

const RANGES = ["1H", "1D", "1W", "1M", "1Y"] as const;

export default function AssetScreen() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const asset = getAssetMeta(symbol ?? "BTC");
  const [range, setRange] = useState<(typeof RANGES)[number]>("1D");
  const [balance, setBalance] = useState(0);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    try {
      const data = await mobileApi.balances(userId);
      const hit = data.balances.find((b) => b.assetCode === asset.symbol);
      setBalance(hit?.available ?? 0);
    } catch {
      setBalance(0);
    }
  }, [asset.symbol]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <Screen>
      <Header
        title={asset.name}
        onBack={() => router.back()}
        right={
          <IconButton
            name="bell"
            onPress={() => router.push("/notif-settings")}
            accessibilityLabel="Price alert"
          />
        }
      />
      <Text style={styles.price}>{t("mobile.markets.noPrice")}</Text>
      <Muted>{t("mobile.asset.today")}</Muted>
      <View style={styles.seg}>
        {RANGES.map((r) => (
          <Pressable
            key={r}
            onPress={() => setRange(r)}
            style={[styles.segBtn, range === r && styles.segOn]}
          >
            <Text style={[styles.segText, range === r && { color: colors.brand }]}>{r}</Text>
          </Pressable>
        ))}
      </View>
      <Panel soft style={styles.bal}>
        <View>
          <Muted>{t("mobile.asset.balance")}</Muted>
          <Text style={styles.balAmt}>
            {balance.toLocaleString(undefined, { maximumFractionDigits: 6 })} {asset.symbol}
          </Text>
        </View>
      </Panel>
      <Panel soft>
        <Kv label={t("mobile.asset.marketCap")} value={t("mobile.markets.noPrice")} />
        <Kv label={t("mobile.asset.volume")} value={t("mobile.markets.noPrice")} />
        <Kv label={t("mobile.asset.range")} value={t("mobile.markets.noPrice")} />
      </Panel>
      <View style={styles.actions}>
        <Button
          label={t("mobile.asset.buy")}
          variant="primary"
          onPress={() => router.push("/buy")}
        />
        <Button
          label={t("mobile.asset.sell")}
          variant="ghost"
          onPress={() => router.push("/sell")}
        />
        <Button
          label={t("mobile.asset.receive")}
          variant="ghost"
          onPress={() => router.push(`/receive/${asset.symbol}`)}
        />
      </View>
    </Screen>
  );
}

function Kv({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kv}>
      <Text style={styles.kvL}>{label}</Text>
      <Text style={styles.kvV}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  price: {
    fontSize: 34,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    letterSpacing: -1,
  },
  seg: { flexDirection: "row", alignSelf: "center", gap: 4, marginVertical: spacing.sm },
  segBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.brandSoft },
  segText: { color: colors.muted, fontWeight: "700", fontFamily: fonts.textBold, fontSize: 13 },
  bal: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  balAmt: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold, marginTop: 2 },
  kv: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  kvL: { color: colors.muted, fontFamily: fonts.text },
  kvV: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textSemi },
  actions: { flexDirection: "row", gap: 8, marginTop: spacing.sm },
});
