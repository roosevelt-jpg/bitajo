import { Linking, StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Header, ListItem, Muted, Screen } from "@/lib/ui";
import { Icon } from "@/lib/Icon";
import { colors, fonts } from "@/lib/theme";

const DOCS = [
  { key: "mobile.legal.terms", url: "https://bitajo.app/terms" },
  { key: "mobile.legal.privacy", url: "https://bitajo.app/privacy" },
  { key: "mobile.legal.aml", url: "https://bitajo.app/legal" },
  { key: "mobile.legal.risk", url: "https://bitajo.app/legal" },
  { key: "mobile.legal.licences", url: "https://bitajo.app/legal" },
] as const;

export default function LegalScreen() {
  return (
    <Screen>
      <Header title={t("mobile.legal.title")} onBack={() => router.back()} />
      {DOCS.map((d) => (
        <ListItem
          key={d.key}
          title={t(d.key)}
          right={<Icon name="right" color={colors.muted} size={16} />}
          onPress={() => void Linking.openURL(d.url)}
        />
      ))}
      <Muted>{t("mobile.legal.disclaimer")}</Muted>
      <Text style={styles.note}>{t("mobile.legal.note")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { color: colors.muted, fontFamily: fonts.text, fontSize: 12 },
});
