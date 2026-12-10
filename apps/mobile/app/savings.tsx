import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import {
  EmptyState,
  ErrorText,
  Header,
  IconButton,
  Muted,
  OkText,
  Panel,
  ProgressBar,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

type Plan = {
  id: string;
  assetCode: string;
  amountMinor: string;
  interval: string;
  status: string;
  nextRunAt?: string;
  label?: string;
};

export default function SavingsScreen() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) {
      setPlans([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await mobileApi.listSavingsPlans(userId);
      setPlans(res.items ?? []);
      setError(null);
    } catch (err) {
      setPlans([]);
      setError(err instanceof Error ? err.message : t("mobile.savings.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const totalSaved =
    plans.reduce((s, p) => s + Number(p.amountMinor || 0), 0) / 100;

  return (
    <Screen>
      <Header
        title={t("mobile.savings.title")}
        onBack={() => router.back()}
        right={
          <IconButton
            name="plus"
            onPress={() => router.push("/vault-new")}
            accessibilityLabel={t("mobile.savings.newA11y")}
          />
        }
      />

      <Panel style={styles.hero}>
        <Text style={styles.heroSmall}>{t("mobile.savings.totalSaved")}</Text>
        <Text style={styles.heroBig}>
          ${totalSaved.toLocaleString(undefined, { maximumFractionDigits: 2 })}
        </Text>
      </Panel>

      {plans.length ? <Text style={styles.section}>{t("mobile.savings.autoPlans")}</Text> : null}
      {plans.map((p) => {
        const amount = Number(p.amountMinor || 0) / 100;
        return (
          <Pressable
            key={p.id}
            style={styles.vault}
            onPress={() => router.push(`/savings/${p.id}`)}
          >
            <View style={styles.vaultRow}>
              <Text style={styles.vaultName}>{p.label ?? p.assetCode}</Text>
              <View style={[styles.pill, styles.pillBrand]}>
                <Text style={[styles.pillText, { color: colors.brand }]}>{p.status}</Text>
              </View>
            </View>
            <View style={styles.vaultRow}>
              <Text style={styles.vaultAmt}>
                {t("mobile.savings.of", {
                  saved: `$${amount.toLocaleString()}`,
                  target: p.interval,
                })}
              </Text>
              <Muted>{p.assetCode}</Muted>
            </View>
            <ProgressBar pct={p.status === "ACTIVE" ? 60 : 20} />
            {p.nextRunAt ? (
              <Muted>
                {t("mobile.savings.next", {
                  when: new Date(p.nextRunAt).toLocaleString(),
                })}
              </Muted>
            ) : null}
            <Pressable
              onPress={() => {
                setMessage(p.id);
                router.push(`/savings/${p.id}`);
              }}
            >
              <Text style={styles.link}>{t("mobile.savings.view")}</Text>
            </Pressable>
          </Pressable>
        );
      })}

      {!loading && plans.length === 0 ? (
        <EmptyState
          icon="piggy"
          title={t("mobile.savings.empty.title")}
          body={t("mobile.savings.empty.body")}
          actionLabel={t("mobile.savings.newA11y")}
          onAction={() => router.push("/vault-new")}
        />
      ) : null}

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
    gap: 4,
  },
  heroSmall: { color: "rgba(255,255,255,0.8)", fontFamily: fonts.text, fontSize: 13 },
  heroBig: {
    color: colors.onBrand,
    fontSize: 36,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
    letterSpacing: -1,
  },
  vault: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 8,
  },
  vaultRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  vaultName: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold, fontSize: 16 },
  vaultAmt: { color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600" },
  pill: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  pillBrand: { backgroundColor: colors.brandSoft },
  pillText: { fontSize: 12, fontWeight: "700", fontFamily: fonts.textBold },
  section: {
    marginTop: spacing.sm,
    fontFamily: fonts.displaySemi,
    fontWeight: "700",
    color: colors.ink,
    fontSize: 16,
  },
  link: { color: colors.brand, fontFamily: fonts.textSemi, fontWeight: "600", marginTop: 6 },
});
