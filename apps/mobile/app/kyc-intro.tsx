import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import {
  Button,
  ErrorText,
  Header,
  ListItem,
  Muted,
  ProgressBar,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

export default function KycIntroScreen() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    const userId = getUserId();
    if (!userId) {
      router.push("/kyc-bvn");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await mobileApi.startKyc(userId, "L1");
      router.push("/kyc-bvn");
    } catch (err) {
      // Prototype continues even if the API case already exists.
      setError(err instanceof Error ? err.message : "Start failed");
      router.push("/kyc-bvn");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title={t("mobile.kyc.title")} onBack={() => router.back()} />
      <ProgressBar pct={80} />
      <Muted>{t("mobile.kyc.lead")}</Muted>
      <ListItem
        icon={
          <View style={pill(colors.upSoft)}>
            <Icon name="check" color={colors.up} />
          </View>
        }
        title={t("mobile.kyc.tier1")}
        subtitle={t("mobile.kyc.tier1.limit")}
        right={<Badge label={t("mobile.kyc.badge.done")} tone="up" />}
      />
      <ListItem
        icon={
          <View style={pill(colors.brandSoft)}>
            <Icon name="id" color={colors.brand} />
          </View>
        }
        title={t("mobile.kyc.tier2")}
        subtitle={t("mobile.kyc.tier2.limit")}
        right={<Badge label={t("mobile.kyc.badge.next")} tone="brand" />}
      />
      <ListItem
        icon={
          <View style={pill(colors.surface)}>
            <Icon name="home" color={colors.ink} />
          </View>
        }
        title={t("mobile.kyc.tier3")}
        subtitle={t("mobile.kyc.tier3.limit")}
        right={<Badge label={t("mobile.kyc.badge.later")} />}
      />
      <Button
        label={t("mobile.kyc.start")}
        busy={busy}
        block
        onPress={() => void start()}
      />
      <Button
        label={t("mobile.kyc.skip")}
        variant="ghost"
        block
        onPress={() => router.replace("/(tabs)")}
      />
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

function pill(bg: string) {
  return {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: bg,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  };
}

function Badge({ label, tone }: { label: string; tone?: "up" | "brand" }) {
  const bg =
    tone === "up" ? colors.upSoft : tone === "brand" ? colors.brandSoft : colors.surface;
  const fg = tone === "up" ? colors.up : tone === "brand" ? colors.brand : colors.muted;
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeT, { color: fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeT: { fontSize: 12, fontWeight: "600", fontFamily: fonts.textSemi },
});
