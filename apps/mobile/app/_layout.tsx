import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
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
