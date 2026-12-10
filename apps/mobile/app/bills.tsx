import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon, type IconName } from "@/lib/Icon";
import { Header, ListItem, Muted, Screen, Tile } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const CATEGORIES: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/airtime", label: "Airtime", icon: "phone" },
  { href: "/data", label: "Data", icon: "wifi" },
  { href: "/electricity", label: "Electricity", icon: "bolt" },
  { href: "/cable-tv", label: "Cable TV", icon: "tv" },
  { href: "/betting", label: "Betting", icon: "star" },
  { href: "/internet", label: "Internet", icon: "globe" },
];

export default function BillsScreen() {
  return (
    <Screen>
      <Header title="Pay bills" onBack={() => router.back()} />
      <View style={styles.grid}>
        {CATEGORIES.map((c) => (
          <Tile
            key={c.href}
            icon={c.icon}
            label={c.label}
            onPress={() => router.push(c.href as never)}
          />
        ))}
      </View>
      <Text style={styles.h3}>Saved</Text>
      <ListItem
        icon={
          <View style={[styles.ic, { backgroundColor: "#ffcc00" }]}>
            <Text style={{ fontWeight: "800", color: "#000" }}>M</Text>
          </View>
        }
        title="My MTN line"
        subtitle="0803 123 4567"
        right={<Text style={styles.pay}>Pay</Text>}
        onPress={() => router.push("/airtime")}
      />
      <ListItem
        icon={
          <View style={styles.ic}>
            <Icon name="bolt" color={colors.ink} />
          </View>
        }
        title="Home meter"
        subtitle="IKEDC · 45071234589"
        right={<Text style={styles.pay}>Pay</Text>}
        onPress={() => router.push("/electricity")}
      />
      <Muted>More billers open from each category.</Muted>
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
