import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Avatar, Header, ListItem, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const BANKS = [
  { id: "gt", mark: "GT", name: "GTBank · 0123456789", sub: "Ada Okafor · default" },
  { id: "ac", mark: "AC", name: "Access · 0091221022", sub: "Ada Okafor" },
];

export default function BanksScreen() {
  return (
    <Screen>
      <Header title={t("mobile.banks.title")} onBack={() => router.back()} />
      {BANKS.map((b) => (
        <ListItem
          key={b.id}
          icon={<Avatar initials={b.mark} />}
          title={b.name}
          subtitle={b.sub}
        />
      ))}
      <Muted>{t("mobile.banks.note")}</Muted>
      <PrimaryButton label={t("mobile.banks.add")} onPress={() => undefined} />
      <View style={styles.sp} />
      <Text style={styles.note}>{t("mobile.banks.liveNote")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sp: { height: 8 },
  note: { color: colors.muted, fontFamily: fonts.text, fontSize: 12 },
});
