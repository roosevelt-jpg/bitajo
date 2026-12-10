import { Pressable, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Button, Header, ReceiptStub, Screen } from "@/lib/ui";
import { colors } from "@/lib/theme";

export default function ReceiptScreen() {
  const { ref } = useLocalSearchParams<{ ref: string }>();
  const code = ref ?? "BTJ-24D9-7781";

  return (
    <Screen>
      <Header
        title={t("mobile.receipt.title")}
        onBack={() => router.back()}
        right={
          <Pressable
            onPress={() => undefined}
            accessibilityLabel="Share"
            hitSlop={8}
            style={styles.share}
          >
            <Icon name="send" color={colors.ink} />
          </Pressable>
        }
      />
      <ReceiptStub
        title={t("mobile.receipt.sold")}
        amount="₦792,610.00"
        status={t("mobile.receipt.completed")}
        rows={[
          { label: t("mobile.receipt.ref"), value: code },
          { label: t("mobile.receipt.date"), value: t("mobile.receipt.dateValue") },
          { label: t("mobile.receipt.rate"), value: t("mobile.receipt.rateValue") },
          { label: t("mobile.receipt.paidTo"), value: t("mobile.receipt.paidValue") },
          { label: t("mobile.receipt.session"), value: "000013261210" },
        ]}
      />
      <Button
        label={t("mobile.receipt.report")}
        variant="ghost"
        block
        onPress={() => router.push("/support")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  share: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});
