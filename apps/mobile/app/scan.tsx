import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon } from "@/lib/Icon";
import { Button } from "@/lib/ui";
import { fonts, radius, spacing } from "@/lib/theme";

export default function ScanScreen() {
  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <Pressable
          onPress={() => router.back()}
          style={styles.close}
          accessibilityLabel="Close"
          hitSlop={8}
        >
          <Icon name="x" color="#fff" />
        </Pressable>
        <Text style={styles.title}>Scan to pay</Text>
        <View style={{ width: 44 }} />
      </View>
      <View style={styles.stage}>
        <View style={styles.frame} />
        <Text style={styles.hint}>Point at a BITAJO or wallet QR code</Text>
      </View>
      <View style={styles.foot}>
        <Button
          label="Show my code"
          variant="lime"
          block
          onPress={() => router.replace("/receive/USDT")}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0b0d17" },
  top: {
    paddingTop: 54,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  close: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: "#fff",
    fontWeight: "700",
    fontFamily: fonts.displaySemi,
    fontSize: 18,
  },
  stage: { flex: 1, alignItems: "center", justifyContent: "center" },
  frame: {
    width: 260,
    height: 260,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.85)",
  },
  hint: {
    position: "absolute",
    bottom: 48,
    color: "rgba(255,255,255,0.85)",
    fontFamily: fonts.text,
  },
  foot: { padding: spacing.lg, paddingBottom: 40 },
});
