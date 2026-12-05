import { Linking, Text } from "react-native";
import Constants from "expo-constants";
import { router } from "expo-router";
import { getUserId, endSession } from "@/lib/session";
import { getRefreshToken, mobileApi } from "@/lib/api";
import { Muted, Panel, PrimaryButton, Screen, Title } from "@/lib/ui";
import { colors } from "@/lib/theme";

const PRIVACY_URL = "https://bitajo.app/privacy";
const TERMS_URL = "https://bitajo.app/terms";
const SUPPORT_EMAIL = "mailto:support@bitajo.app";

export default function SettingsScreen() {
  const apiUrl =
    (typeof process !== "undefined" && process.env?.EXPO_PUBLIC_API_URL) ||
    "http://localhost:3001";
  const version = Constants.expoConfig?.version ?? "1.0.0";

  async function logout() {
    try {
      const rt = getRefreshToken();
      if (rt) await mobileApi.logout(rt);
    } catch {
      // ignore
    }
    await endSession();
    router.replace("/login");
  }

  return (
    <Screen>
      <Title>Settings</Title>
      <Panel>
        <Text style={{ color: colors.sand, fontWeight: "700" }}>Bitajo {version}</Text>
        <Muted>{`User ${getUserId() ?? "—"}`}</Muted>
        <Muted>{`API ${apiUrl}`}</Muted>
      </Panel>
      <PrimaryButton label="Privacy policy" onPress={() => void Linking.openURL(PRIVACY_URL)} />
      <PrimaryButton label="Terms of use" onPress={() => void Linking.openURL(TERMS_URL)} />
      <PrimaryButton label="Email support" onPress={() => void Linking.openURL(SUPPORT_EMAIL)} />
      <PrimaryButton label="Sign out" onPress={() => void logout()} />
    </Screen>
  );
}
