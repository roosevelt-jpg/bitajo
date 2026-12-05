import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { attachPushListeners } from "@/lib/push";

export default function RootLayout() {
  useEffect(() => {
    return attachPushListeners({
      onReceive: () => {
        // Foreground notification hook — wire analytics later
      },
      onRespond: () => {
        // Deep-link from notification response — expand per product routes
      },
    });
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0B1C1F" },
          headerTintColor: "#D2B48C",
          contentStyle: { backgroundColor: "#0B1C1F" },
        }}
      />
    </>
  );
}
