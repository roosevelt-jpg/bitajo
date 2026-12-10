import { Pressable, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Icon } from "@/lib/Icon";
import { Button, Header, ReceiptStub, Screen } from "@/lib/ui";
import { colors } from "@/lib/theme";

export default function ReceiptScreen() {
  const { ref } = useLocalSearchParams<{ ref: string }>();
  const code = ref ?? "BTJ-24D9-7781";

  return (
    <Screen>
      <Header
        title="Receipt"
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
        title="You sold 500 USDT"
        amount="₦792,610.00"
        status="Completed"
        rows={[
          { label: "Reference", value: code },
          { label: "Date", value: "Dec 10, 11:02" },
          { label: "Rate", value: "₦1,585.22" },
          { label: "Paid to", value: "GTBank •••• 6789" },
          { label: "Session ID", value: "000013261210" },
        ]}
      />
      <Button
        label="Report a problem"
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
