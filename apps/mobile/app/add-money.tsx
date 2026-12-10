import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon, type IconName } from "@/lib/Icon";
import { Header, ListItem, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const OPTIONS: Array<{
  href: string;
  titleKey: string;
  subKey: string;
  icon: IconName;
}> = [
  {
    href: "/receive/USDT",
    titleKey: "mobile.addMoney.crypto",
    subKey: "mobile.addMoney.crypto.sub",
    icon: "wallet",
  },
  {
    href: "/deposit-ngn",
    titleKey: "mobile.addMoney.ngn",
    subKey: "mobile.addMoney.ngn.sub",
    icon: "building",
  },
  {
    href: "/usd",
    titleKey: "mobile.addMoney.usd",
    subKey: "mobile.addMoney.usd.sub",
    icon: "globe",
  },
];

export default function AddMoneyScreen() {
  return (
    <Screen>
      <Header title={t("mobile.addMoney.title")} onBack={() => router.back()} />
      {OPTIONS.map((o) => (
        <ListItem
          key={o.href}
          icon={
            <View style={styles.ic}>
              <Icon name={o.icon} color={colors.ink} />
            </View>
          }
          title={t(o.titleKey)}
          subtitle={t(o.subKey)}
          right={<Icon name="right" color={colors.muted} size={16} />}
          onPress={() => router.push(o.href as never)}
        />
      ))}
      <Text style={styles.note}>{t("mobile.addMoney.note")}</Text>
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
