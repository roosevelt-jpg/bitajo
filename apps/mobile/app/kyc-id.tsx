import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon } from "@/lib/Icon";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function KycIdScreen() {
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
        <Text style={styles.title}>Front of ID</Text>
        <View style={{ width: 44 }} />
      </View>
      <View style={styles.stage}>
        <View style={styles.frame} />
        <Text style={styles.hint}>Fit your National ID inside the frame</Text>
      </View>
      <View style={styles.foot}>
        <Pressable
          style={styles.shutter}
          onPress={() => router.push("/kyc-selfie")}
          accessibilityLabel="Capture"
        />
        <Pressable onPress={() => router.push("/kyc-selfie")}>
          <Text style={styles.alt}>Upload from gallery instead</Text>
        </Pressable>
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
    width: 290,
    height: 170,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.85)",
  },
  hint: {
    position: "absolute",
    bottom: 48,
    color: "rgba(255,255,255,0.85)",
    fontFamily: fonts.text,
  },
  foot: {
    padding: spacing.lg,
    paddingBottom: 40,
    alignItems: "center",
    gap: 14,
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 5,
    borderColor: "#fff",
    backgroundColor: colors.lime,
  },
  alt: { color: "#fff", fontFamily: fonts.text, fontSize: 13 },
});
