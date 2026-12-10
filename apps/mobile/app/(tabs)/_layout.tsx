import { Pressable, StyleSheet, Text, View } from "react-native";
import { Tabs, router } from "expo-router";
import { Icon } from "@/lib/Icon";
import { t } from "@/lib/content";
import { colors, fonts } from "@/lib/theme";

function TabIcon({
  name,
  focused,
  label,
}: {
  name: "home" | "wallet" | "card" | "user";
  focused: boolean;
  label: string;
}) {
  const color = focused ? colors.brand : colors.muted;
  return (
    <View style={styles.tabItem}>
      <Icon name={name} color={color} size={22} />
      <Text style={[styles.tabLabel, { color }]}>{label}</Text>
    </View>
  );
}

function ActionsFab() {
  return (
    <Pressable
      accessibilityLabel="Quick actions"
      onPress={() => router.push("/(tabs)/actions")}
      style={styles.fab}
    >
      <Icon name="swap" color={colors.onBrand} size={24} />
    </Pressable>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: fonts.displaySemi, fontWeight: "700" },
        tabBarStyle: {
          backgroundColor: colors.bg,
          borderTopColor: colors.line,
          height: 84,
          paddingTop: 8,
        },
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("mobile.tabs.home"),
          headerShown: false,
          tabBarIcon: ({ focused }) => (
            <TabIcon name="home" focused={focused} label={t("mobile.tabs.home")} />
          ),
        }}
      />
      <Tabs.Screen
        name="wallets"
        options={{
          title: t("mobile.tabs.wallets"),
          tabBarIcon: ({ focused }) => (
            <TabIcon name="wallet" focused={focused} label={t("mobile.tabs.wallets")} />
          ),
        }}
      />
      <Tabs.Screen
        name="actions"
        options={{
          title: "Actions",
          headerShown: false,
          tabBarButton: () => <ActionsFab />,
        }}
      />
      <Tabs.Screen
        name="cards"
        options={{
          title: t("mobile.tabs.cards"),
          tabBarIcon: ({ focused }) => (
            <TabIcon name="card" focused={focused} label={t("mobile.tabs.cards")} />
          ),
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: t("mobile.tabs.me"),
          tabBarIcon: ({ focused }) => (
            <TabIcon name="user" focused={focused} label={t("mobile.tabs.me")} />
          ),
        }}
      />
      {/* Legacy routes kept hidden so deep links don't break during migration */}
      <Tabs.Screen name="move" options={{ href: null }} />
      <Tabs.Screen name="spend" options={{ href: null }} />
      <Tabs.Screen name="more" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabItem: { alignItems: "center", gap: 3, minWidth: 64 },
  tabLabel: { fontSize: 11, fontWeight: "600", fontFamily: fonts.textSemi },
  fab: {
    width: 52,
    height: 52,
    marginTop: -18,
    borderRadius: 26,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.brand,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
});
