import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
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
      <Header title={t("mobile.vaultNew.title")} onBack={() => router.back()} />
      <Field
        value={name}
        onChangeText={setName}
        placeholder={t("mobile.vaultNew.namePh")}
      />
      <Field
        keyboardType="decimal-pad"
        value={target}
        onChangeText={setTarget}
        placeholder={t("mobile.vaultNew.targetPh")}
      />
      <View style={styles.choices}>
        <Pressable
          style={[styles.choice, kind === "flex" && styles.choiceOn]}
          onPress={() => setKind("flex")}
        >
          <Text style={styles.choiceTitle}>{t("mobile.vaultNew.flex")}</Text>
          <Muted>{t("mobile.vaultNew.flexRate")}</Muted>
        </Pressable>
        <Pressable
          style={[styles.choice, kind === "locked" && styles.choiceOn]}
          onPress={() => setKind("locked")}
        >
          <Text style={styles.choiceTitle}>{t("mobile.vaultNew.locked")}</Text>
          <Muted>{t("mobile.vaultNew.lockedRate")}</Muted>
        </Pressable>
      </View>
      <Muted>{t("mobile.vaultNew.autoSave")}</Muted>
      <PrimaryButton
        label={t("mobile.vaultNew.cta")}
        busy={busy}
        onPress={create}
      />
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
