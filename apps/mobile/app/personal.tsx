import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { loadProfile, saveProfile } from "@/lib/profile";
import { Field, Header, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

export default function PersonalScreen() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [tag, setTag] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void loadProfile().then((p) => {
      setFirstName(p.firstName);
      setLastName(p.lastName);
      setDob(p.dob);
      setEmail(p.email);
      setPhone(p.phone);
      setTag(p.tag);
    });
  }, []);

  return (
    <Screen>
      <Header title={t("mobile.personal.title")} onBack={() => router.back()} />
      <Field
        value={firstName}
        onChangeText={setFirstName}
        placeholder={t("mobile.personal.namePh")}
      />
      <Field value={dob} onChangeText={setDob} placeholder={t("mobile.personal.dobPh")} />
      <Field
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder={t("mobile.personal.emailPh")}
      />
      <Field
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder={t("mobile.personal.phonePh")}
      />
      <Field
        value={tag}
        onChangeText={setTag}
        autoCapitalize="none"
        placeholder={t("mobile.personal.tagPh")}
      />
      <Muted>{t("mobile.personal.hint")}</Muted>
      <PrimaryButton
        label={t("mobile.personal.save")}
        onPress={() => {
          void saveProfile({
            firstName,
            lastName: lastName || firstName.split(/\s+/).slice(1).join(" "),
            dob,
            email,
            phone,
            tag: tag.replace(/^@/, ""),
          }).then(() => {
            setSaved(true);
            router.back();
          });
        }}
      />
      {saved ? <Text style={styles.ok}>{t("mobile.personal.saved")}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  ok: { color: colors.up, fontFamily: fonts.textSemi },
});
