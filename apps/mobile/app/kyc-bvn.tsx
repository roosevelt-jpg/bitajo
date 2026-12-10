import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import {
  Field,
  Header,
  Muted,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function KycBvnScreen() {
  const [mode, setMode] = useState<"BVN" | "NIN">("BVN");
  const [value, setValue] = useState("22214567871");

  return (
    <Screen>
      <Header title={t("mobile.kyc.bvn.step")} onBack={() => router.back()} />
      <Text style={styles.h2}>{t("mobile.kyc.bvn.your", { mode })}</Text>
      <View style={styles.seg}>
        {(["BVN", "NIN"] as const).map((m) => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            style={[styles.segBtn, mode === m && styles.segOn]}
          >
            <Text style={[styles.segT, mode === m && { color: colors.brand }]}>{m}</Text>
          </Pressable>
        ))}
      </View>
      <Field
        value={value}
        onChangeText={setValue}
        keyboardType="number-pad"
        placeholder={mode === "BVN" ? t("mobile.kyc.bvn.ph") : t("mobile.kyc.nin.ph")}
      />
      <Muted>
        {mode === "BVN" ? t("mobile.kyc.bvn.hint") : t("mobile.kyc.nin.hint")}
      </Muted>
      <Panel soft style={styles.banner}>
        <Icon name="lock" color={colors.brand} size={18} />
        <Text style={styles.bannerT}>{t("mobile.kyc.bvn.privacy")}</Text>
      </Panel>
      <PrimaryButton
        label={t("mobile.kyc.bvn.verify")}
        disabled={value.replace(/\D/g, "").length < 11}
        onPress={() => router.push("/kyc-id")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  h2: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    marginTop: spacing.sm,
  },
  seg: { flexDirection: "row", gap: 8, alignSelf: "flex-start" },
  segBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  segOn: { backgroundColor: colors.brandSoft },
  segT: { fontFamily: fonts.textSemi, fontWeight: "600", color: colors.muted },
  banner: { flexDirection: "row", alignItems: "center", gap: 10 },
  bannerT: { color: colors.ink, fontFamily: fonts.textSemi, flex: 1 },
});
