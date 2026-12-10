import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon, type IconName } from "@/lib/Icon";
import { Avatar, Header, ListItem, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const OPTIONS: Array<{ href: string; title: string; sub: string; icon: IconName }> = [
  {
    href: "/send-tag",
    title: "To a BITAJO user",
    sub: "Free and instant with @tag",
    icon: "users",
  },
  {
    href: "/send-bank",
    title: "To a bank account",
    sub: "Any Nigerian bank · ₦50",
    icon: "building",
  },
  {
    href: "/crypto-withdraw",
    title: "To a crypto wallet",
    sub: "Network fee applies",
    icon: "wallet",
  },
];

const RECENT = ["CN", "KA", "TB", "IB"];

export default function SendHubScreen() {
  return (
    <Screen>
      <Header title="Send" onBack={() => router.back()} />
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
      <Text style={styles.h3}>Recent</Text>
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
