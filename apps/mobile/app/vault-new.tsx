import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import {
  Field,
  Header,
  Muted,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function VaultNewScreen() {
  const [name, setName] = useState("New laptop");
  const [target, setTarget] = useState("1500");
  const [kind, setKind] = useState<"flex" | "locked">("flex");
  const [busy, setBusy] = useState(false);

  function create() {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      router.replace("/savings");
    }, 400);
  }

  return (
    <Screen>
      <Header title="New vault" onBack={() => router.back()} />
      <Field value={name} onChangeText={setName} placeholder="Name" />
      <Field
        keyboardType="decimal-pad"
        value={target}
        onChangeText={setTarget}
        placeholder="Target amount (USD)"
      />
      <View style={styles.choices}>
        <Pressable
          style={[styles.choice, kind === "flex" && styles.choiceOn]}
          onPress={() => setKind("flex")}
        >
          <Text style={styles.choiceTitle}>Flex</Text>
          <Muted>4% p.a.</Muted>
        </Pressable>
        <Pressable
          style={[styles.choice, kind === "locked" && styles.choiceOn]}
          onPress={() => setKind("locked")}
        >
          <Text style={styles.choiceTitle}>Locked</Text>
          <Muted>up to 9%</Muted>
        </Pressable>
      </View>
      <Muted>Auto-save: $25 every week (editable after create)</Muted>
      <PrimaryButton label="Create vault" busy={busy} onPress={create} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: "row", gap: 10 },
  choice: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 4,
  },
  choiceOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  choiceTitle: {
    color: colors.ink,
    fontWeight: "700",
    fontFamily: fonts.textBold,
    fontSize: 16,
  },
});
