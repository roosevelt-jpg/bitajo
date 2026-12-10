import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { Icon } from "@/lib/Icon";
import {
  ErrorText,
  Field,
  Header,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function UsdScreen() {
  const [details, setDetails] = useState<{
    bankName: string;
    accountName: string;
    accountNumber: string;
    routingNumber: string;
    swiftCode?: string | null;
  } | null>(null);
  const [available, setAvailable] = useState(0);
  const [simAmount, setSimAmount] = useState("100");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const ensure = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const [res, bals] = await Promise.all([
        mobileApi.ensureUsdAccount(userId),
        mobileApi.balances(userId),
      ]);
      setDetails(res);
      const usd = bals.balances.find((b) => b.assetCode === "USD" || b.assetCode === "USDT");
      setAvailable(usd?.available ?? 0);
      setMessage(t("mobile.usd.ready"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.usd.failed"));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void ensure();
  }, [ensure]);

  async function simulate() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.simulateUsdInbound({
        userId,
        amountMinor: String(Math.round(Number(simAmount) * 100)),
        providerRef: `m-usd-${Date.now()}`,
      });
      setMessage(`Inbound ${res.deposit.id} · ${res.deposit.status}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.usd.simFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title={t("mobile.usd.title")} onBack={() => router.back()} />
      {details ? (
        <Panel
          style={{
            backgroundColor: colors.brand,
            borderColor: colors.brand,
            gap: spacing.md,
          }}
        >
          <View>
            <Text style={styles.smallOnBrand}>{t("mobile.usd.available")}</Text>
            <Text style={styles.bigOnBrand}>
              ${available.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={styles.divider} />
          <Kv label={t("mobile.usd.holder")} value={details.accountName} />
          <Kv label={t("mobile.usd.accountNo")} value={details.accountNumber} />
          <Kv label={t("mobile.usd.ach")} value={details.routingNumber} />
          <Kv label={t("mobile.usd.wire")} value={details.routingNumber} />
          {details.swiftCode ? (
            <Kv label={t("mobile.usd.swift")} value={details.swiftCode} />
          ) : null}
          <Kv label={t("mobile.usd.bank")} value={details.bankName} />
        </Panel>
      ) : (
        <Muted>{t("mobile.usd.loading")}</Muted>
      )}
      {details ? (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Pressable
            style={styles.ghostBtn}
            onPress={() => setMessage(`Ready · ${details.accountNumber}`)}
          >
            <Icon name="copy" size={16} color={colors.ink} />
            <Text style={styles.ghostText}>{t("mobile.usd.copyAll")}</Text>
          </Pressable>
          <Pressable style={styles.primaryBtn} onPress={() => router.push("/sell")}>
            <Text style={styles.primaryText}>{t("mobile.usd.toNaira")}</Text>
          </Pressable>
        </View>
      ) : null}
      <PrimaryButton
        label={t("mobile.usd.refresh")}
        busy={busy}
        onPress={() => void ensure()}
      />

      <Muted>{t("mobile.usd.sandbox")}</Muted>
      <Field
        keyboardType="decimal-pad"
        value={simAmount}
        onChangeText={setSimAmount}
        placeholder={t("mobile.usd.amountPh")}
      />
      <PrimaryButton
        label={t("mobile.usd.simulate")}
        busy={busy}
        onPress={() => void simulate()}
      />

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

function Kv({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={styles.kvValue}>{value}</Text>
    </View>
  );
}

const styles = {
  smallOnBrand: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    fontFamily: fonts.text,
  },
  bigOnBrand: {
    color: colors.onBrand,
    fontSize: 36,
    fontWeight: "800" as const,
    fontFamily: fonts.displayExtra,
    letterSpacing: -1,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  kvLabel: { color: "#c9cdff", fontSize: 13, fontFamily: fonts.text },
  kvValue: {
    color: colors.onBrand,
    fontWeight: "700" as const,
    fontFamily: fonts.textSemi,
    flexShrink: 1,
    textAlign: "right" as const,
  },
  ghostBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 6,
  },
  ghostText: { color: colors.ink, fontWeight: "600" as const, fontFamily: fonts.textSemi },
  primaryBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  primaryText: {
    color: colors.onBrand,
    fontWeight: "600" as const,
    fontFamily: fonts.textSemi,
  },
};
