import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Icon } from "@/lib/Icon";
import { Button, Muted, Panel, PrimaryButton, Screen, Timeline } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function KycPendingScreen() {
  return (
    <Screen>
      <View style={styles.center}>
        <View style={styles.stamp}>
          <Icon name="clock" size={40} color={colors.brand} />
        </View>
        <Text style={styles.h2}>{"We're checking your details"}</Text>
        <Muted>Usually about 5 minutes. We will notify you.</Muted>
        <Panel soft style={styles.timeline}>
          <Timeline
            steps={[
              { label: "BVN matched", done: true },
              { label: "ID uploaded", done: true },
              { label: "Face match", pending: true, sub: "In review" },
            ]}
          />
        </Panel>
      </View>
      <PrimaryButton label="Go to home" onPress={() => router.replace("/(tabs)")} />
      <Button
        label="Chat with support"
        variant="ghost"
        block
        onPress={() => router.push("/support")}
      />
    </Screen>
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
});
