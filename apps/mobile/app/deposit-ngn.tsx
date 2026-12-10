import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { Icon } from "@/lib/Icon";
import {
  ErrorText,
  Header,
  Muted,
  OkText,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function DepositNgnScreen() {
  const [account, setAccount] = useState("9024118734");
  const [bank, setBank] = useState("Wema Bank");
  const [holder, setHolder] = useState("BITAJO / Ada Okafor");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    try {
      const res = await mobileApi.ensureVirtualAccount(userId);
      setAccount(res.accountNumber);
      setBank(res.bankName ?? "Bank");
      if (res.accountName) setHolder(res.accountName);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.deposit.ngn.failed"));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function copy() {
    setMessage(`Ready to paste · ${account.replace(/\s/g, "")}`);
  }

  const pretty = account.replace(/(\d{4})(?=\d)/g, "$1 ").trim();

  return (
    <Screen>
      <Header title={t("mobile.deposit.ngn.title")} onBack={() => router.back()} />
      <View style={styles.card}>
        <Text style={styles.small}>{t("mobile.deposit.ngn.to")}</Text>
        <Text style={styles.num}>{pretty}</Text>
        <Text style={styles.meta}>
          {bank} · {holder}
        </Text>
        <Pressable style={styles.copy} onPress={copy}>
          <Icon name="copy" color={colors.limeInk} size={16} />
          <Text style={styles.copyT}>{t("mobile.deposit.ngn.copy")}</Text>
        </Pressable>
      </View>
      <Muted>{t("mobile.deposit.ngn.hint")}</Muted>
      <PrimaryButton
        label={t("mobile.deposit.ngn.refresh")}
        busy={busy}
        onPress={() => void refresh()}
      />
      <PrimaryButton
        label={t("mobile.deposit.ngn.simulate")}
        busy={busy}
        onPress={() =>
          router.push({
            pathname: "/deposit",
            params: {},
          })
        }
      />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.brand,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 6,
  },
  small: { color: "rgba(255,255,255,0.8)", fontFamily: fonts.text, fontSize: 13 },
  num: {
    color: "#fff",
    fontSize: 32,
    fontWeight: "800",
    fontFamily: fonts.displayExtra,
    marginVertical: 8,
  },
  meta: { color: "#fff", fontFamily: fonts.textSemi, fontWeight: "600" },
  copy: {
    alignSelf: "flex-start",
    marginTop: 12,
    backgroundColor: colors.lime,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  copyT: { color: colors.limeInk, fontWeight: "700", fontFamily: fonts.textBold },
});
