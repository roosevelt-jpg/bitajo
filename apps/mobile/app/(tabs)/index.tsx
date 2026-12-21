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
import { getAssetMeta } from "@/lib/assets";
import { t, useBanner, useQuickActions, syncMobileContent } from "@/lib/content";
import { Icon, type IconName } from "@/lib/Icon";
import {
  areBalancesHidden,
  hydratePrefs,
  setHideBalances,
  subscribePrefs,
} from "@/lib/prefs";
import {
  loadProfile,
  profileDisplayName,
  profileInitials,
  type UserProfile,
} from "@/lib/profile";
import { getUserId } from "@/lib/session";
import {
  Avatar,
  Banner,
  ErrorText,
  IconButton,
  ListItem,
  Muted,
  Tile,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

const CURRENCY_MARKS: Record<string, string> = {
  GHS: "₵",
  NGN: "₦",
  USD: "$",
  USDT: "₮",
  USDC: "$",
  BTC: "₿",
  ETH: "Ξ",
};

function currencyMark(code: string) {
  return CURRENCY_MARKS[code.toUpperCase()] ?? "";
}

type Recent = {
  id: string;
  title: string;
  subtitle: string;
  amount: string;
  icon: IconName;
  href: string;
};

export default function HomeTab() {
  const [balances, setBalances] = useState<
    Array<{ assetCode: string; available: number; isHomeFiat?: boolean; isForeignFiat?: boolean }>
  >([]);
  const [homeFiat, setHomeFiat] = useState("GHS");
  const [foreignFiat, setForeignFiat] = useState("NGN");
  const [crossHold, setCrossHold] = useState(false);
  const [country, setCountry] = useState("GH");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [hidden, setHidden] = useState(areBalancesHidden());
  const [flipped, setFlipped] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [recent, setRecent] = useState<Recent[]>([]);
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
      const [data, p, hist] = await Promise.all([
        mobileApi.balances(id),
        loadProfile(),
        mobileApi.history(id).catch(() => ({ items: [] as Array<{
          id: string;
          type: string;
          status: string;
          amountMinor?: string;
          assetCode?: string;
          createdAt: string;
        }> })),
      ]);
      setBalances(data.balances);
      setHomeFiat(data.homeFiat);
      setForeignFiat(data.foreignFiat);
      setCrossHold(data.crossHoldEnabled);
      setCountry(data.countryCode);
      setProfile(p);
      setRecent(
        hist.items.slice(0, 5).map((item) => ({
          id: item.id,
          title: `${item.type} · ${item.status}`,
          subtitle: new Date(item.createdAt).toLocaleString(),
          amount:
            item.amountMinor && item.assetCode
              ? `${(Number(item.amountMinor) / 100).toLocaleString()} ${item.assetCode}`
              : "—",
          icon: item.type.toLowerCase().includes("deposit")
            ? "receive"
            : item.type.toLowerCase().includes("gift")
              ? "gift"
              : "swap",
          href: `/receipt/${item.id}`,
        })),
      );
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
  const name = profile ? profileDisplayName(profile) : "";
  const greetName = name || t("mobile.home.guest");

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
            <Avatar initials={profile ? profileInitials(profile) : "?"} />
            <View>
              <Text style={styles.greetMuted}>{t("mobile.home.greeting")}</Text>
              <Text style={styles.greetName}>{greetName}</Text>
            </View>
          </View>
          <View style={styles.topActions}>
            <IconButton name="qr" onPress={() => router.push("/scan")} accessibilityLabel="Scan" />
            <IconButton
              name="bell"
              badge={recent.length > 0}
              onPress={() => router.push("/notifications")}
              accessibilityLabel="Notifications"
            />
          </View>
        </View>

        <Pressable style={styles.balanceCard} onPress={() => setFlipped((value) => !value)}>
          <View style={styles.balanceHead}>
            <Text style={styles.balanceLabel}>{flipped ? "Each currency" : t("mobile.home.total")}</Text>
            <Pressable
              onPress={() => {
                const next = !hidden;
                setHidden(next);
                void setHideBalances(next);
              }}
              hitSlop={8}
              accessibilityLabel={hidden ? "Show balances" : "Hide balances"}
            >
              <Icon name="eye" size={18} color="#fff" />
            </Pressable>
          </View>
          {flipped ? (
            <View style={{ gap: 4 }}>
              {balances.map((row) => (
                <Text key={row.assetCode} style={styles.balanceMeta}>
                  {row.assetCode} · {hidden ? "••••" : row.available.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </Text>
              ))}
            </View>
          ) : (
            <>
              <Text style={styles.balance}>{amountLabel}</Text>
              <Text style={styles.balanceMeta}>
                {country} · {homeFiat}
                {crossHold ? ` · hold ${foreignFiat}` : ""} · tap to flip
              </Text>
            </>
          )}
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
        </Pressable>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Your currencies</Text>
          <Pressable
            onPress={() => {
              const next = !hidden;
              setHidden(next);
              void setHideBalances(next);
            }}
          >
            <Text style={styles.seeAll}>{hidden ? "Show balances" : "Hide balances"}</Text>
          </Pressable>
        </View>
        <View style={styles.currencyGrid}>
          {balances.map((row) => {
            const meta = getAssetMeta(row.assetCode);
            return (
              <View key={row.assetCode} style={styles.currencyCard}>
                <View style={styles.currencyTop}>
                  <View style={[styles.currencyMark, { backgroundColor: meta.color }]}>
                    <Text style={styles.currencyMarkText}>{meta.mark}</Text>
                  </View>
                  <Text style={styles.currencyCode}>{row.assetCode}</Text>
                </View>
                <Text style={styles.currencyAmount}>
                  {hidden
                    ? "••••"
                    : `${currencyMark(row.assetCode)}${row.available.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`}
                </Text>
                <Text style={styles.currencyMeta}>
                  {row.isHomeFiat ? "Home currency" : row.isForeignFiat ? "Foreign currency" : "Wallet"}
                </Text>
                <View style={styles.currencyActions}>
                  <Pressable style={styles.currencyAction} onPress={() => router.push("/add-money")}>
                    <Text style={styles.currencyActionText}>Add</Text>
                  </Pressable>
                  <Pressable style={styles.currencyAction} onPress={() => router.push("/swap")}>
                    <Text style={styles.currencyActionText}>Swap</Text>
                  </Pressable>
                  <Pressable style={styles.currencyAction} onPress={() => router.push("/send")}>
                    <Text style={styles.currencyActionText}>Send</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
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
        {recent.length === 0 ? (
          <Muted>{t("mobile.home.recentEmpty")}</Muted>
        ) : (
          recent.map((r) => (
            <ListItem
              key={r.id}
              icon={
                <View style={styles.avatarIc}>
                  <Icon name={r.icon} color={colors.ink} />
                </View>
              }
              title={r.title}
              subtitle={r.subtitle}
              right={<Text style={styles.amt}>{r.amount}</Text>}
              onPress={() => router.push(r.href as never)}
            />
          ))
        )}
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
    backgroundColor: "#1a24d6",
    borderRadius: 18,
    padding: spacing.md,
    gap: 8,
    minHeight: 168,
  },
  balanceHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  balanceLabel: { color: "rgba(255,255,255,.78)", fontFamily: fonts.text },
  balance: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
    letterSpacing: -1,
  },
  balanceMeta: { color: "rgba(255,255,255,.82)", fontFamily: fonts.text },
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
  ctaPrimaryText: { color: colors.onBrand, fontWeight: "700", fontFamily: fonts.textBold },
  ctaGhost: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,.45)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  ctaGhostText: { color: "#fff", fontWeight: "600", fontFamily: fonts.textSemi },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  currencyGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  currencyCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  currencyTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  currencyMark: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  currencyMarkText: { color: "#fff", fontSize: 11, fontWeight: "800", fontFamily: fonts.textBold },
  currencyCode: { color: colors.muted, fontFamily: fonts.textSemi, fontSize: 12, fontWeight: "700" },
  currencyAmount: { color: colors.ink, fontFamily: fonts.displaySemi, fontSize: 16, fontWeight: "700" },
  currencyMeta: { color: colors.muted, fontFamily: fonts.text, fontSize: 12 },
  currencyActions: { flexDirection: "row", gap: 4, marginTop: 4 },
  currencyAction: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(11,13,23,.06)",
  },
  currencyActionText: { color: colors.ink, fontSize: 11, fontWeight: "700", fontFamily: fonts.textSemi },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { color: colors.ink, fontWeight: "700", fontFamily: fonts.displaySemi, fontSize: 16 },
  seeAll: { color: colors.brand, fontFamily: fonts.textSemi, fontWeight: "600" },
  avatarIc: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  amt: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold },
});
