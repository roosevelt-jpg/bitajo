import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { attachPushListeners } from "@/lib/push";
import { colors } from "@/lib/theme";

export default function RootLayout() {
  useEffect(() => {
    return attachPushListeners({});
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.sand,
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ title: "Sign in" }} />
        <Stack.Screen name="signup" options={{ title: "Create account" }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="deposit" options={{ title: "Deposit" }} />
        <Stack.Screen name="withdraw" options={{ title: "Withdraw" }} />
        <Stack.Screen name="convert" options={{ title: "Convert" }} />
        <Stack.Screen name="send" options={{ title: "Send" }} />
        <Stack.Screen name="crypto-withdraw" options={{ title: "Crypto out" }} />
        <Stack.Screen name="history" options={{ title: "History" }} />
        <Stack.Screen name="cards" options={{ title: "Cards" }} />
        <Stack.Screen name="bills" options={{ title: "Bills" }} />
        <Stack.Screen name="gift-cards" options={{ title: "Gift cards" }} />
        <Stack.Screen name="usd" options={{ title: "USD account" }} />
        <Stack.Screen name="kyc" options={{ title: "KYC" }} />
        <Stack.Screen name="security" options={{ title: "Security" }} />
        <Stack.Screen name="support" options={{ title: "Support" }} />
        <Stack.Screen name="savings" options={{ title: "Savings" }} />
        <Stack.Screen name="referrals" options={{ title: "Referrals" }} />
        <Stack.Screen name="business" options={{ title: "Business" }} />
        <Stack.Screen name="checkout" options={{ title: "Checkout" }} />
        <Stack.Screen name="ops" options={{ title: "Ops" }} />
        <Stack.Screen name="settings" options={{ title: "Settings" }} />
      </Stack>
    </>
  );
}
