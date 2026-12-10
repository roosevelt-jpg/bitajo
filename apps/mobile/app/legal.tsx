import { Linking, StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { Header, ListItem, Muted, Screen } from "@/lib/ui";
import { Icon } from "@/lib/Icon";
import { colors, fonts } from "@/lib/theme";

const DOCS = [
  { label: "Terms of use", url: "https://bitajo.app/terms" },
  { label: "Privacy policy", url: "https://bitajo.app/privacy" },
  { label: "AML and KYC policy", url: "https://bitajo.app/legal" },
  { label: "Risk disclosure", url: "https://bitajo.app/legal" },
  { label: "Licences", url: "https://bitajo.app/legal" },
];

export default function LegalScreen() {
  return (
    <Screen>
      <Header title="Legal" onBack={() => router.back()} />
      {DOCS.map((d) => (
        <ListItem
          key={d.label}
          title={d.label}
          right={<Icon name="right" color={colors.muted} size={16} />}
          onPress={() => void Linking.openURL(d.url)}
        />
      ))}
      <Muted>BITAJO is not a bank. Banking and custody by licensed partners.</Muted>
      <Text style={styles.note}>Policies open in the browser.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { color: colors.muted, fontFamily: fonts.text, fontSize: 12 },
});
