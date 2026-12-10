import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { EmptyState, Header, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

export default function BanksScreen() {
  return (
    <Screen>
      <Header title={t("mobile.banks.title")} onBack={() => router.back()} />
      <EmptyState
        icon="building"
        title={t("mobile.banks.empty.title")}
        body={t("mobile.banks.empty.body")}
      />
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
