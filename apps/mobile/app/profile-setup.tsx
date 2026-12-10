import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Field, Header, Muted, PrimaryButton, ProgressBar, Screen, Title } from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

export default function ProfileSetupScreen() {
  const [first, setFirst] = useState("Ada");
  const [last, setLast] = useState("Okafor");
  const [dob, setDob] = useState("18 / 04 / 1996");
  const [tag, setTag] = useState("adaokafor");

  return (
    <Screen>
      <Header title="" onBack={() => router.back()} />
      <ProgressBar pct={65} />
      <Title>About you</Title>
      <Muted>Use your name exactly as on your ID.</Muted>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Field value={first} onChangeText={setFirst} placeholder="First name" />
        </View>
        <View style={{ flex: 1 }}>
          <Field value={last} onChangeText={setLast} placeholder="Last name" />
        </View>
      </View>
      <Field value={dob} onChangeText={setDob} placeholder="Date of birth" />
      <Field value={tag} onChangeText={setTag} autoCapitalize="none" placeholder="@tag" />
      <Text style={styles.hint}>Available</Text>
      <PrimaryButton label="Continue" onPress={() => router.replace("/kyc-intro")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  hint: { color: colors.up, fontFamily: fonts.textSemi, fontWeight: "600", marginTop: -4 },
});
