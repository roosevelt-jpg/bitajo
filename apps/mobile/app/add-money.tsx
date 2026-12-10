import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon, type IconName } from "@/lib/Icon";
import { Header, ListItem, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const OPTIONS: Array<{ href: string; title: string; sub: string; icon: IconName }> = [
  {
    href: "/receive/USDT",
    title: "Deposit crypto",
    sub: "BTC, USDT, ETH and more",
    icon: "wallet",
  },
  {
    href: "/deposit-ngn",
    title: "Naira bank transfer",
    sub: "Your dedicated account",
    icon: "building",
  },
  {
    href: "/usd",
    title: "Receive USD",
    sub: "ACH or wire",
    icon: "globe",
  },
];

export default function AddMoneyScreen() {
  return (
    <Screen>
      <Header title="Add money" onBack={() => router.back()} />
      {OPTIONS.map((o) => (
        <ListItem
          key={o.href}
          icon={
            <View style={styles.ic}>
              <Icon name={o.icon} color={colors.ink} />
            </View>
          }
          title={o.title}
          subtitle={o.sub}
          right={<Icon name="right" color={colors.muted} size={16} />}
          onPress={() => router.push(o.href as never)}
        />
      ))}
      <Text style={styles.note}>Pick a rail — balances update after confirmation.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ic: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  note: { color: colors.muted, fontFamily: fonts.text, fontSize: 12, marginTop: 8 },
});
