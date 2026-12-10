import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi } from "@/lib/api";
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
      setError(err instanceof Error ? err.message : "Status failed");
    }
  }, [id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const paid = /paid|settled|complete|approved/i.test(status);
  const reviewing = !paid;

  return (
    <Screen>
      <View style={styles.center}>
        <View style={styles.stamp}>
          <Icon name="clock" size={40} color={colors.brand} />
        </View>
        <Text style={styles.h2}>Card submitted</Text>
        <Muted>
          {`Trade ${ref}${brand ? ` · ${brand}` : ""} is being checked. ₦${Number(
            settlement,
          ).toLocaleString()} will be paid in about 10 to 15 minutes.`}
        </Muted>
        <Panel soft style={styles.timeline}>
          <Step label="Submitted" done />
          <Step label="Reviewing" done={!reviewing} pending={reviewing} />
          <Step label="Paid" done={paid} pending={!paid} />
        </Panel>
        <ErrorText>{error}</ErrorText>
      </View>
      <Button
        label="Chat with support"
        variant="ghost"
        block
        onPress={() => router.push("/support")}
      />
      <PrimaryButton label="Done" onPress={() => router.replace("/(tabs)")} />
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
