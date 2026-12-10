import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { Field, Header, Muted, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

export default function PersonalScreen() {
  const [email, setEmail] = useState("ada@example.com");
  const [phone, setPhone] = useState("+234 803 123 4567");
  const [tag, setTag] = useState("adaokafor");
  const [saved, setSaved] = useState(false);

  return (
    <Screen>
      <Header title="Personal details" onBack={() => router.back()} />
      <Field value="Ada Okafor" editable={false} placeholder="Full name" />
      <Field value="18 Apr 1996" editable={false} placeholder="Date of birth" />
      <Field
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="Email"
      />
      <Field value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="Phone" />
      <Field value={tag} onChangeText={setTag} autoCapitalize="none" placeholder="@tag" />
      <Muted>Name and birth date come from your verified ID.</Muted>
      <PrimaryButton
        label="Save"
        onPress={() => {
          setSaved(true);
          router.back();
        }}
      />
      {saved ? <Text style={styles.ok}>Saved</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  ok: { color: colors.up, fontFamily: fonts.textSemi },
});
