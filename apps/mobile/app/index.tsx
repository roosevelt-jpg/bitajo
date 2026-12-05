import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { bootstrapSession, establishSession } from "@/lib/session";
import { unlockWithBiometrics } from "@/lib/biometrics";
import { colors } from "@/lib/theme";

export default function BootScreen() {
  useEffect(() => {
    void (async () => {
      try {
        const unlocked = await unlockWithBiometrics();
        if (unlocked) {
          await establishSession({
            accessToken: unlocked.accessToken,
            userId: unlocked.userId,
          });
          router.replace("/(tabs)");
          return;
        }
        const userId = await bootstrapSession();
        router.replace(userId ? "/(tabs)" : "/login");
      } catch {
        router.replace("/login");
      }
    })();
  }, []);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
      }}
    >
      <ActivityIndicator color={colors.mint} size="large" />
    </View>
  );
}
