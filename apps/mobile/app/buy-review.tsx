import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { t } from "@/lib/content";
import { PinConfirmSheet } from "@/lib/pin";
import { Header, Muted, Panel, PrimaryButton, Screen } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function BuyReviewScreen() {
  const params = useLocalSearchParams<{ pay?: string; get?: string }>();
  const pay = Number(params.pay ?? 150000);
  const get = params.get ?? "93.11";
  const [pinOpen, setPinOpen] = useState(false);

  function confirm(_pin: string) {
    setPinOpen(false);
    router.replace({
      pathname: "/success",
      params: {
        title: t("mobile.buyReview.successTitle"),
        body: t("mobile.buyReview.successBody", {
          amount: get,
          pay: pay.toLocaleString(),
        }),
        receipt: `/receipt/BTJ-${Date.now()}`,
      },
    });
  }

  return (
    <Screen>
      <Header title={t("mobile.buyReview.title")} onBack={() => router.back()} />
      <View style={styles.stub}>
        <View style={styles.coin}>
          <Text style={styles.coinMark}>{t("mobile.buyReview.mark")}</Text>
        </View>
        <Muted>{t("mobile.buyReview.youllGet")}</Muted>
        <Text style={styles.big}>{t("mobile.buyReview.amount", { amount: get })}</Text>
        <View style={styles.perf} />
        <Panel soft style={{ width: "100%" }}>
          <Row
            label={t("mobile.buyReview.youPay")}
            value={t("mobile.buyReview.payValue", { amount: pay.toLocaleString() })}
          />
          <Row label={t("mobile.buyReview.rate")} value={t("mobile.buyReview.rateValue")} />
          <Row label={t("mobile.buyReview.from")} value={t("mobile.buyReview.fromValue")} />
        </Panel>
      </View>
      <PrimaryButton
        label={t("mobile.buyReview.cta")}
        onPress={() => setPinOpen(true)}
      />
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.buyReview.pinTitle")}
        subtitle={t("mobile.buyReview.pinSub", { amount: get })}
        onCancel={() => setPinOpen(false)}
        onConfirm={confirm}
      />
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowL}>{label}</Text>
      <Text style={styles.rowV}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stub: { alignItems: "center", gap: 8, paddingVertical: spacing.lg },
  coin: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#26a17b",
    alignItems: "center",
    justifyContent: "center",
  },
  coinMark: { color: "#fff", fontWeight: "800", fontSize: 20, fontFamily: fonts.displayExtra },
  big: {
    fontSize: 34,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    letterSpacing: -1,
  },
  perf: {
    width: "100%",
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: colors.line,
    marginVertical: spacing.sm,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  rowL: { color: colors.muted, fontFamily: fonts.text },
  rowV: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textSemi },
});
