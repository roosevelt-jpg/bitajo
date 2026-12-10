import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Avatar, Header, ListItem, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

const BANKS = [
  { id: "gt", mark: "GT", name: "GTBank · 0123456789", sub: "Ada Okafor · default" },
  { id: "ac", mark: "AC", name: "Access · 0091221022", sub: "Ada Okafor" },
];

export default function BanksScreen() {
  return (
    <Screen>
      <Header title="Bank accounts" onBack={() => router.back()} />
      {BANKS.map((b) => (
        <ListItem
          key={b.id}
          icon={<Avatar initials={b.mark} />}
          title={b.name}
          subtitle={b.sub}
        />
      ))}
      <Muted>Accounts must be in your own name.</Muted>
      <PrimaryButton label="Add bank account" onPress={() => undefined} />
      <View style={styles.sp} />
      <Text style={styles.note}>Live bank linking ships with payout rails.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sp: { height: 8 },
  note: { color: colors.muted, fontFamily: fonts.text, fontSize: 12 },
});
