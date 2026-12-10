import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { isFeatureEnabled, t } from "@/lib/content";
import { Icon, type IconName } from "@/lib/Icon";
import { Header, ListItem, Muted, Screen, Tile } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const CATEGORIES: Array<{ href: string; labelKey: string; icon: IconName }> = [
  { href: "/airtime", labelKey: "mobile.bills.airtime", icon: "phone" },
  { href: "/data", labelKey: "mobile.bills.data", icon: "wifi" },
  { href: "/electricity", labelKey: "mobile.bills.electricity", icon: "bolt" },
  { href: "/cable-tv", labelKey: "mobile.bills.cable", icon: "tv" },
  { href: "/betting", labelKey: "mobile.bills.betting", icon: "star" },
  { href: "/internet", labelKey: "mobile.bills.internet", icon: "globe" },
];

export default function BillsScreen() {
  useEffect(() => {
    if (!isFeatureEnabled("bills")) router.replace("/(tabs)");
  }, []);

  return (
    <Screen>
      <Header title={t("mobile.bills.title")} onBack={() => router.back()} />
      <View style={styles.grid}>
        {CATEGORIES.map((c) => (
          <Tile
            key={c.href}
            icon={c.icon}
            label={t(c.labelKey)}
            onPress={() => router.push(c.href as never)}
          />
        ))}
      </View>
      <Text style={styles.h3}>{t("mobile.bills.saved")}</Text>
      <ListItem
        icon={
          <View style={[styles.ic, { backgroundColor: "#ffcc00" }]}>
            <Text style={{ fontWeight: "800", color: "#000" }}>
              {t("mobile.bills.saved.mtn.mark")}
            </Text>
          </View>
        }
        title={t("mobile.bills.saved.mtn")}
        subtitle={t("mobile.bills.saved.mtn.sub")}
        right={<Text style={styles.pay}>{t("mobile.bills.pay")}</Text>}
        onPress={() => router.push("/airtime")}
      />
      <ListItem
        icon={
          <View style={styles.ic}>
            <Icon name="bolt" color={colors.ink} />
          </View>
        }
        title={t("mobile.bills.saved.meter")}
        subtitle={t("mobile.bills.saved.meter.sub")}
        right={<Text style={styles.pay}>{t("mobile.bills.pay")}</Text>}
        onPress={() => router.push("/electricity")}
      />
      <Muted>{t("mobile.bills.more")}</Muted>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between",
  },
  h3: {
    marginTop: 12,
    fontWeight: "700",
    fontFamily: fonts.displaySemi,
    color: colors.ink,
    fontSize: 18,
  },
  ic: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  pay: {
    color: colors.brand,
    fontFamily: fonts.textSemi,
    fontWeight: "600",
    paddingHorizontal: 8,
  },
});
