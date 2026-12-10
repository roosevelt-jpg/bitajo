import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { saveProfile } from "@/lib/profile";
import { Field, Header, Muted, PrimaryButton, ProgressBar, Screen, Title } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

export default function ProfileSetupScreen() {
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [dob, setDob] = useState("");
  const [tag, setTag] = useState("");

  return (
    <Screen>
      <Header title="" onBack={() => router.back()} />
      <ProgressBar pct={65} />
      <Title>{t("mobile.profile.title")}</Title>
      <Muted>{t("mobile.profile.lead")}</Muted>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Field
            value={first}
            onChangeText={setFirst}
            placeholder={t("mobile.profile.first")}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Field
            value={last}
            onChangeText={setLast}
            placeholder={t("mobile.profile.last")}
          />
        </View>
      </View>
      <Field
        value={dob}
        onChangeText={setDob}
        placeholder={t("mobile.profile.dob")}
      />
      <Field
        value={tag}
        onChangeText={setTag}
        autoCapitalize="none"
        placeholder={t("mobile.profile.tag")}
      />
      <Text style={styles.hint}>{t("mobile.profile.available")}</Text>
      <PrimaryButton
        label={t("mobile.profile.continue")}
        disabled={!first.trim() || !last.trim()}
        onPress={() => {
          void saveProfile({
            firstName: first.trim(),
            lastName: last.trim(),
            dob: dob.trim(),
            tag: tag.replace(/^@/, "").trim(),
          }).then(() => router.replace("/kyc-intro"));
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  hint: { color: colors.up, fontFamily: fonts.textSemi, fontWeight: "600", marginTop: -4 },
});
