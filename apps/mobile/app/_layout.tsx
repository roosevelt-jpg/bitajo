import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import {
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import { attachPushListeners } from "@/lib/push";
import { attachAppLifecycle } from "@/lib/lifecycle";
import { attachDeepLinkListeners } from "@/lib/deepLinks";
import { colors, fonts } from "@/lib/theme";

export default function RootLayout() {
  const [loaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    const stopLifecycle = attachAppLifecycle();
    const stopPush = attachPushListeners({});
    const stopLinks = attachDeepLinkListeners();
    return () => {
      stopLifecycle();
      stopPush();
      stopLinks();
    };
  }, []);

  if (!loaded) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontWeight: "700", fontFamily: fonts.displaySemi },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ title: "Sign in" }} />
        <Stack.Screen name="forgot" options={{ headerShown: false }} />
        <Stack.Screen name="signup" options={{ title: "Create account", headerShown: false }} />
        <Stack.Screen name="otp" options={{ headerShown: false }} />
        <Stack.Screen name="create-pin" options={{ headerShown: false }} />
        <Stack.Screen name="biometrics" options={{ headerShown: false }} />
        <Stack.Screen name="notif-permission" options={{ headerShown: false }} />
        <Stack.Screen name="profile-setup" options={{ headerShown: false }} />
        <Stack.Screen name="pin-unlock" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="more-services" options={{ title: "More", headerShown: false }} />
        <Stack.Screen name="add-money" options={{ headerShown: false }} />
        <Stack.Screen name="deposit" options={{ title: "Deposit" }} />
        <Stack.Screen name="deposit-ngn" options={{ headerShown: false }} />
        <Stack.Screen name="withdraw" options={{ title: "Withdraw", headerShown: false }} />
        <Stack.Screen name="buy" options={{ headerShown: false }} />
        <Stack.Screen name="buy-review" options={{ headerShown: false }} />
        <Stack.Screen name="sell" options={{ headerShown: false }} />
        <Stack.Screen name="swap" options={{ headerShown: false }} />
        <Stack.Screen name="convert" options={{ title: "Convert", headerShown: false }} />
        <Stack.Screen name="send" options={{ title: "Send", headerShown: false }} />
        <Stack.Screen name="send-tag" options={{ headerShown: false }} />
        <Stack.Screen name="send-bank" options={{ headerShown: false }} />
        <Stack.Screen name="send-crypto" options={{ headerShown: false }} />
        <Stack.Screen name="success" options={{ headerShown: false }} />
        <Stack.Screen name="crypto-withdraw" options={{ headerShown: false }} />
        <Stack.Screen name="scan" options={{ headerShown: false }} />
        <Stack.Screen name="receive/[symbol]" options={{ headerShown: false }} />
        <Stack.Screen name="asset/[symbol]" options={{ headerShown: false }} />
        <Stack.Screen name="markets" options={{ headerShown: false }} />
        <Stack.Screen name="history" options={{ headerShown: false }} />
        <Stack.Screen name="cards" options={{ title: "Cards" }} />
        <Stack.Screen name="card-create" options={{ headerShown: false }} />
        <Stack.Screen name="card-fund" options={{ headerShown: false }} />
        <Stack.Screen name="card-settings" options={{ headerShown: false }} />
        <Stack.Screen name="bills" options={{ title: "Bills", headerShown: false }} />
        <Stack.Screen name="airtime" options={{ headerShown: false }} />
        <Stack.Screen name="data" options={{ headerShown: false }} />
        <Stack.Screen name="electricity" options={{ headerShown: false }} />
        <Stack.Screen name="cable-tv" options={{ headerShown: false }} />
        <Stack.Screen name="betting" options={{ headerShown: false }} />
        <Stack.Screen name="internet" options={{ headerShown: false }} />
        <Stack.Screen name="gift-cards" options={{ headerShown: false }} />
        <Stack.Screen name="giftcards/index" options={{ headerShown: false }} />
        <Stack.Screen name="giftcards/[brand]" options={{ headerShown: false }} />
        <Stack.Screen name="giftcards/trade/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="usd" options={{ headerShown: false }} />
        <Stack.Screen name="usd-account" options={{ headerShown: false }} />
        <Stack.Screen name="kyc" options={{ title: "KYC", headerShown: false }} />
        <Stack.Screen name="kyc-intro" options={{ headerShown: false }} />
        <Stack.Screen name="kyc-bvn" options={{ headerShown: false }} />
        <Stack.Screen name="kyc-id" options={{ headerShown: false }} />
        <Stack.Screen name="kyc-selfie" options={{ headerShown: false }} />
        <Stack.Screen name="kyc-pending" options={{ headerShown: false }} />
        <Stack.Screen name="security" options={{ title: "Security" }} />
        <Stack.Screen name="personal" options={{ headerShown: false }} />
        <Stack.Screen name="banks" options={{ headerShown: false }} />
        <Stack.Screen name="notif-settings" options={{ headerShown: false }} />
        <Stack.Screen name="legal" options={{ headerShown: false }} />
        <Stack.Screen name="support" options={{ title: "Support", headerShown: false }} />
        <Stack.Screen name="notifications" options={{ headerShown: false }} />
        <Stack.Screen name="offline" options={{ headerShown: false }} />
        <Stack.Screen name="maintenance" options={{ headerShown: false }} />
        <Stack.Screen name="receipt/[ref]" options={{ headerShown: false }} />
        <Stack.Screen name="savings" options={{ title: "Savings", headerShown: false }} />
        <Stack.Screen name="savings/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="vault-new" options={{ headerShown: false }} />
        <Stack.Screen name="paylinks" options={{ headerShown: false }} />
        <Stack.Screen name="paylink-new" options={{ headerShown: false }} />
        <Stack.Screen name="referrals" options={{ title: "Rewards", headerShown: false }} />
        <Stack.Screen name="business" options={{ title: "Business" }} />
        <Stack.Screen name="checkout" options={{ title: "Checkout" }} />
        <Stack.Screen name="ops" options={{ title: "Ops" }} />
        <Stack.Screen name="settings" options={{ title: "Settings" }} />
      </Stack>
    </>
  );
}
