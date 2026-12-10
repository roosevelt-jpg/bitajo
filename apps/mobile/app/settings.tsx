import { useEffect, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import Constants from "expo-constants";
import { router } from "expo-router";
import { getUserId, endSession } from "@/lib/session";
import { getRefreshToken, mobileApi } from "@/lib/api";
import { loadCountry, saveCountry, type LaunchCountry } from "@/lib/country";
import {
  areBalancesHidden,
  hydratePrefs,
  setHideBalances,
  subscribePrefs,
} from "@/lib/prefs";
import { Muted, Panel, PrimaryButton, Screen, Switch, Title } from "@/lib/ui";
import { colors } from "@/lib/theme";

const PRIVACY_URL = "https://bitajo.app/privacy";
const TERMS_URL = "https://bitajo.app/terms";
const COOKIES_URL = "https://bitajo.app/cookies";
const AUP_URL = "https://bitajo.app/acceptable-use";
const LEGAL_URL = "https://bitajo.app/legal";
const SUPPORT_EMAIL = "mailto:support@bitajo.app";

export default function SettingsScreen() {
  const apiUrl =
    (typeof process !== "undefined" && process.env?.EXPO_PUBLIC_API_URL) ||
    "http://localhost:3001";
  const version = Constants.expoConfig?.version ?? "1.0.0";
  const [country, setCountry] = useState<LaunchCountry>("NG");
  const [hideBalances, setHide] = useState(areBalancesHidden());

  useEffect(() => {
    void loadCountry().then(setCountry);
    void hydratePrefs().then(() => setHide(areBalancesHidden()));
    return subscribePrefs(() => setHide(areBalancesHidden()));
  }, []);

  async function pickCountry(code: LaunchCountry) {
    setCountry(code);
    await saveCountry(code);
  }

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
        <Text style={{ color: colors.brand, fontWeight: "700" }}>Bitajo {version}</Text>
        <Muted>{`User ${getUserId() ?? "—"}`}</Muted>
        <Muted>{`API ${apiUrl}`}</Muted>
      </Panel>

      <Panel>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Muted>Hide balances</Muted>
          <Switch
            value={hideBalances}
            onChange={(v) => {
              setHide(v);
              void setHideBalances(v);
            }}
          />
        </View>
      </Panel>

      <Muted>Preferred launch market (catalog / helpers)</Muted>
      <View style={{ flexDirection: "row", gap: 12 }}>
        {(["NG", "GH"] as LaunchCountry[]).map((c) => (
          <Pressable key={c} onPress={() => void pickCountry(c)}>
            <Text
              style={{
                color: country === c ? colors.brand : colors.muted,
                fontWeight: "700",
                paddingVertical: 8,
              }}
            >
              {c === "NG" ? "Nigeria" : "Ghana"}
            </Text>
          </Pressable>
        ))}
      </View>

      <PrimaryButton label="Privacy policy" onPress={() => void Linking.openURL(PRIVACY_URL)} />
      <PrimaryButton label="Terms of service" onPress={() => void Linking.openURL(TERMS_URL)} />
      <PrimaryButton label="Cookie policy" onPress={() => void Linking.openURL(COOKIES_URL)} />
      <PrimaryButton label="Acceptable use" onPress={() => void Linking.openURL(AUP_URL)} />
      <PrimaryButton label="All legal policies" onPress={() => void Linking.openURL(LEGAL_URL)} />
      <PrimaryButton label="Email support" onPress={() => void Linking.openURL(SUPPORT_EMAIL)} />
      <PrimaryButton label="Sign out" onPress={() => void logout()} />
    </Screen>
  );
}
