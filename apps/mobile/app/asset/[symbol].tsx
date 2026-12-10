import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { getAsset } from "@/lib/assets";
import { t } from "@/lib/content";
import { Sparkline } from "@/lib/Sparkline";
import { Button, Header, IconButton, Muted, Panel, Screen } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

const RANGES = ["1H", "1D", "1W", "1M", "1Y"] as const;

export default function AssetScreen() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const asset = getAsset(symbol ?? "BTC");
  const [range, setRange] = useState<(typeof RANGES)[number]>("1D");
  const up = asset.changePct >= 0;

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
      <Text style={styles.price}>
        ${asset.priceUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </Text>
      <Text style={[styles.chg, { color: up ? colors.up : colors.down }]}>
        {up ? "+" : ""}
        {((asset.priceUsd * asset.changePct) / 100).toLocaleString(undefined, {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        })}{" "}
        ({up ? "+" : ""}
        {asset.changePct.toFixed(1)}%) {t("mobile.asset.today")}
      </Text>
      <Sparkline points={asset.spark} color={asset.color} />
      <View style={styles.seg}>
        {RANGES.map((r) => (
          <Pressable key={r} onPress={() => setRange(r)} style={[styles.segBtn, range === r && styles.segOn]}>
            <Text style={[styles.segText, range === r && { color: colors.brand }]}>{r}</Text>
          </Pressable>
        ))}
      </View>
      <Panel soft style={styles.bal}>
        <View>
          <Muted>{t("mobile.asset.balance")}</Muted>
          <Text style={styles.balAmt}>
            {asset.balance.toLocaleString(undefined, { maximumFractionDigits: 6 })} {asset.symbol}
          </Text>
        </View>
        <Text style={styles.balUsd}>
          ${asset.balanceUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </Text>
      </Panel>
      <Panel soft>
        <Kv label={t("mobile.asset.marketCap")} value={asset.marketCap} />
        <Kv label={t("mobile.asset.volume")} value={asset.volume24h} />
        <Kv label={t("mobile.asset.range")} value={asset.range24h} />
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
  chg: { fontFamily: fonts.textSemi, fontWeight: "600", marginBottom: spacing.sm },
  seg: { flexDirection: "row", alignSelf: "center", gap: 4, marginVertical: spacing.sm },
  segBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.brandSoft },
  segText: { color: colors.muted, fontWeight: "700", fontFamily: fonts.textBold, fontSize: 13 },
  bal: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  balAmt: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold, marginTop: 2 },
  balUsd: { color: colors.ink, fontWeight: "700", fontFamily: fonts.displaySemi },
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
