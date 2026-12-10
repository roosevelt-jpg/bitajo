import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { Icon } from "@/lib/Icon";
import {
  Button,
  ErrorText,
  Muted,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function GiftcardTradeStatusScreen() {
  const { id, amount, brand } = useLocalSearchParams<{
    id?: string;
    amount?: string;
    brand?: string;
  }>();
  const ref = id ?? "GC-4471";
  const [status, setStatus] = useState("REVIEWING");
  const [settlement, setSettlement] = useState(amount ?? "118000");
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId || !id) return;
    try {
      const res = await mobileApi.giftCardOrders(userId);
      const order = res.items.find((o) => o.id === id);
      if (order) {
        setStatus(order.status);
        setSettlement(order.settlementMinor);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.giftcards.trade.failed"));
    }
  }, [id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const paid = /paid|settled|complete|approved/i.test(status);
  const reviewing = !paid;
  const brandPart = brand ? ` · ${brand}` : "";

  return (
    <Screen>
      <View style={styles.center}>
        <View style={styles.stamp}>
          <Icon name="clock" size={40} color={colors.brand} />
        </View>
        <Text style={styles.h2}>{t("mobile.giftcards.trade.title")}</Text>
        <Muted>
          {t("mobile.giftcards.trade.body", {
            ref,
            brandPart,
            amount: Number(settlement).toLocaleString(),
          })}
        </Muted>
        <Panel soft style={styles.timeline}>
          <Step label={t("mobile.giftcards.trade.submitted")} done />
          <Step
            label={t("mobile.giftcards.trade.reviewing")}
            done={!reviewing}
            pending={reviewing}
          />
          <Step label={t("mobile.giftcards.trade.paid")} done={paid} pending={!paid} />
        </Panel>
        <ErrorText>{error}</ErrorText>
      </View>
      <Button
        label={t("mobile.giftcards.trade.chat")}
        variant="ghost"
        block
        onPress={() => router.push("/support")}
      />
      <PrimaryButton
        label={t("mobile.giftcards.trade.done")}
        onPress={() => router.replace("/(tabs)")}
      />
    </Screen>
  );
}

function Step({
  label,
  done,
  pending,
}: {
  label: string;
  done?: boolean;
  pending?: boolean;
}) {
  return (
    <View style={styles.ev}>
      <View
        style={[
          styles.dot,
          done ? styles.dotDone : pending ? styles.dotPending : styles.dotIdle,
        ]}
      >
        {done ? <Icon name="check" size={14} color={colors.up} /> : null}
      </View>
      <Text style={styles.evT}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  stamp: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  h2: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    textAlign: "center",
  },
  timeline: { width: "100%", marginTop: spacing.md },
  ev: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  dotDone: { backgroundColor: colors.upSoft },
  dotPending: { backgroundColor: colors.surface2, borderWidth: 2, borderColor: colors.brand },
  dotIdle: { backgroundColor: colors.surface2, borderWidth: 2, borderColor: colors.line },
  evT: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold },
});
