import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Field,
  Header,
  Muted,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function VaultNewScreen() {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [kind, setKind] = useState<"flex" | "locked">("flex");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    const userId = getUserId();
    if (!userId) return;
    const amount = Number(target);
    if (!Number.isFinite(amount) || amount <= 0) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.createSavingsPlan({
        userId,
        assetCode: "USD",
        amountMinor: String(Math.round(amount * 100)),
        interval: kind === "locked" ? "monthly" : "weekly",
        label: name.trim() || t("mobile.vaultNew.defaultLabel"),
      });
      router.replace(`/savings/${res.plan.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.vaultNew.createFailed"));
    } finally {
      setBusy(false);
    }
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
        disabled={!target.trim()}
        onPress={() => void create()}
      />
      <ErrorText>{error}</ErrorText>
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
