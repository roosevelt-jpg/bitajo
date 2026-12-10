import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { mobileApi } from "@/lib/api";
import { t, useBanner, useQuickActions, syncMobileContent } from "@/lib/content";
import { Icon, type IconName } from "@/lib/Icon";
import {
  areBalancesHidden,
  hydratePrefs,
  setHideBalances,
  subscribePrefs,
} from "@/lib/prefs";
import { getUserId } from "@/lib/session";
import {
  Avatar,
  Banner,
  ErrorText,
  IconButton,
  ListItem,
  Tile,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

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
  const [hidden, setHidden] = useState(areBalancesHidden());
  const actions = useQuickActions("home");
  const homeBanner = useBanner("mobile.home");

  useEffect(() => {
    void hydratePrefs().then(() => setHidden(areBalancesHidden()));
    return subscribePrefs(() => setHidden(areBalancesHidden()));
  }, []);

  const refresh = useCallback(async () => {
    const id = getUserId();
    if (!id) {
      router.replace("/login");
      return;
    }
    try {
      void syncMobileContent();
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

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const usd = balances.find((b) => b.assetCode === "USD" || b.assetCode === "USDT");
  const primary = usd ?? balances.find((b) => b.assetCode === homeFiat) ?? balances[0];
  const amount = primary
    ? primary.available.toLocaleString(undefined, { minimumFractionDigits: 2 })
    : "—";
  const amountLabel = primary ? `${hidden ? "••••••" : amount} ${primary.assetCode}` : "—";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.shell}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.brand}
            onRefresh={() => {
              setRefreshing(true);
              void refresh().finally(() => setRefreshing(false));
            }}
          />
        }
      >
        <View style={styles.topRow}>
          <View style={styles.greet}>
            <Avatar initials="AO" />
            <View>
              <Text style={styles.greetMuted}>{t("mobile.home.greeting")}</Text>
              <Text style={styles.greetName}>Ada</Text>
            </View>
          </View>
          <View style={styles.topActions}>
            <IconButton name="qr" onPress={() => router.push("/scan")} accessibilityLabel="Scan" />
            <IconButton
              name="bell"
              badge
              onPress={() => router.push("/notifications")}
              accessibilityLabel="Notifications"
            />
          </View>
        </View>

        <View style={styles.balanceCard}>
          <View style={styles.balanceHead}>
            <Text style={styles.balanceLabel}>{t("mobile.home.total")}</Text>
            <Pressable
              onPress={() => {
                const next = !hidden;
                setHidden(next);
                void setHideBalances(next);
              }}
              hitSlop={8}
              accessibilityLabel={hidden ? "Show balances" : "Hide balances"}
            >
              <Icon name="eye" size={18} color={colors.muted} />
            </Pressable>
          </View>
          <Text style={styles.balance}>{amountLabel}</Text>
          <Text style={styles.balanceMeta}>
            {country} · {homeFiat}
            {crossHold ? ` · hold ${foreignFiat}` : ""}
          </Text>
          <View style={styles.ctaRow}>
            <Pressable style={styles.ctaPrimary} onPress={() => router.push("/add-money")}>
              <Icon name="plus" size={16} color={colors.onBrand} />
              <Text style={styles.ctaPrimaryText}>{t("mobile.home.add")}</Text>
            </Pressable>
            <Pressable style={styles.ctaGhost} onPress={() => router.push("/withdraw")}>
              <Icon name="minus" size={16} color={colors.ink} />
              <Text style={styles.ctaGhostText}>{t("mobile.home.cashout")}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.tiles}>
          {actions.map((a) => (
            <Tile
              key={a.id}
              icon={(a.iconKey as IconName) || "more"}
              label={a.label}
              onPress={() => router.push(a.route as never)}
            />
          ))}
        </View>

        {homeBanner ? (
          <Banner
            title={homeBanner.title}
            body={homeBanner.body}
            tone={homeBanner.tone}
            onPress={() =>
              homeBanner.route ? router.push(homeBanner.route as never) : undefined
            }
          />
        ) : null}

        <ErrorText>{error}</ErrorText>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>{t("mobile.home.recent")}</Text>
          <Pressable onPress={() => router.push("/history")}>
            <Text style={styles.seeAll}>{t("mobile.home.seeAll")}</Text>
          </Pressable>
        </View>
        <ListItem
          icon={
            <View style={styles.avatarIc}>
              <Icon name="minus" color={colors.ink} />
            </View>
          }
          title={t("mobile.history.demo.soldUsdt")}
          subtitle={t("mobile.history.group.today")}
          right={<Text style={styles.up}>+₦792,610</Text>}
          onPress={() => router.push("/history")}
        />
        <ListItem
          icon={
            <View style={styles.avatarIc}>
              <Icon name="gift" color={colors.ink} />
            </View>
          }
          title={t("mobile.history.demo.amazon")}
          subtitle={t("mobile.history.demo.pending")}
          right={<Text style={styles.amt}>₦118,000</Text>}
          onPress={() =>
            router.push({
              pathname: "/giftcards/trade/[id]",
              params: { id: "GC-4471", amount: "118000", brand: "Amazon" },
            })
          }
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  shell: { padding: spacing.lg, gap: spacing.md, paddingBottom: 48 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  greet: { flexDirection: "row", alignItems: "center", gap: 10 },
  greetMuted: { color: colors.muted, fontSize: 13, fontFamily: fonts.text },
  greetName: { color: colors.ink, fontWeight: "700", fontFamily: fonts.displaySemi },
  topActions: { flexDirection: "row", gap: 8 },
  balanceCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 8,
  },
  balanceHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  balanceLabel: { color: colors.muted, fontFamily: fonts.text },
  balance: {
    color: colors.ink,
    fontSize: 40,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
    letterSpacing: -1,
  },
  balanceMeta: { color: colors.muted, fontSize: 13, fontFamily: fonts.text },
  ctaRow: { flexDirection: "row", gap: 10, marginTop: 8 },
  ctaPrimary: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  ctaPrimaryText: { color: colors.onBrand, fontWeight: "600", fontFamily: fonts.textSemi },
  ctaGhost: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  ctaGhostText: { color: colors.ink, fontWeight: "600", fontFamily: fonts.textSemi },
  tiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between",
  },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: colors.ink, fontFamily: fonts.displaySemi },
  seeAll: { color: colors.brand, fontWeight: "600", fontSize: 13, fontFamily: fonts.textSemi },
  avatarIc: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  up: { color: colors.up, fontWeight: "700", fontVariant: ["tabular-nums"] },
  amt: { color: colors.ink, fontWeight: "700", fontVariant: ["tabular-nums"] },
});
