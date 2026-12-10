import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon, type IconName } from "@/lib/Icon";
import { Avatar, Header, ListItem, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const OPTIONS: Array<{
  href: string;
  titleKey: string;
  subKey: string;
  icon: IconName;
}> = [
  {
    href: "/send-tag",
    titleKey: "mobile.send.option.tag",
    subKey: "mobile.send.option.tag.sub",
    icon: "users",
  },
  {
    href: "/send-bank",
    titleKey: "mobile.send.option.bank",
    subKey: "mobile.send.option.bank.sub",
    icon: "building",
  },
  {
    href: "/send-crypto",
    titleKey: "mobile.send.option.crypto",
    subKey: "mobile.send.option.crypto.sub",
    icon: "wallet",
  },
];

const RECENT = ["CN", "KA", "TB", "IB"];

export default function SendHubScreen() {
  return (
    <Screen>
      <Header title={t("mobile.send.title")} onBack={() => router.back()} />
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
      <Text style={styles.h3}>{t("mobile.send.recent")}</Text>
      <View style={styles.recent}>
        {RECENT.map((r) => (
          <ListItem
            key={r}
            icon={<Avatar initials={r} />}
            title={`@${r.toLowerCase()}`}
            onPress={() => router.push("/send-tag")}
          />
        ))}
      </View>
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
  h3: {
    marginTop: 8,
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
    fontFamily: fonts.displaySemi,
  },
  recent: { gap: 4 },
});
