import { useEffect, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import Constants from "expo-constants";
import { router } from "expo-router";
import { getUserId, endSession } from "@/lib/session";
import { getRefreshToken, mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { loadCountry, saveCountry, type LaunchCountry } from "@/lib/country";
import {
  areBalancesHidden,
  hydratePrefs,
  setHideBalances,
  subscribePrefs,
} from "@/lib/prefs";
import { Muted, Panel, PrimaryButton, Screen, Switch, Title } from "@/lib/ui";
import { colors } from "@/lib/theme";

const PRIVACY_URL = "https://sawamoney.com/privacy";
const TERMS_URL = "https://sawamoney.com/terms";
const COOKIES_URL = "https://sawamoney.com/cookies";
const AUP_URL = "https://sawamoney.com/acceptable-use";
const LEGAL_URL = "https://sawamoney.com/legal";
const SUPPORT_EMAIL = "mailto:support@sawamoney.com";

export default function SettingsScreen() {
  const apiUrl =
    (typeof process !== "undefined" && process.env?.EXPO_PUBLIC_API_URL) ||
    "http://localhost:3001";
  const version = Constants.expoConfig?.version ?? "1.0.0";
  const [country, setCountry] = useState<LaunchCountry>("GH");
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
      <Title>{t("mobile.settings.title")}</Title>
      <Panel>
        <Text style={{ color: colors.brand, fontWeight: "700" }}>
          {t("mobile.settings.appVersion", { version })}
        </Text>
        <Muted>{t("mobile.settings.user", { id: getUserId() ?? t("mobile.markets.noPrice") })}</Muted>
        <Muted>{t("mobile.settings.api", { url: apiUrl })}</Muted>
      </Panel>

      <Panel>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Muted>{t("mobile.settings.hideBalances")}</Muted>
          <Switch
            value={hideBalances}
            onChange={(v) => {
              setHide(v);
              void setHideBalances(v);
            }}
          />
        </View>
      </Panel>

      <Muted>{t("mobile.settings.market")}</Muted>
      <View style={{ flexDirection: "row", gap: 12 }}>
        {(["GH", "NG"] as LaunchCountry[]).map((c) => (
          <Pressable key={c} onPress={() => void pickCountry(c)}>
            <Text
              style={{
                color: country === c ? colors.brand : colors.muted,
                fontWeight: "700",
                paddingVertical: 8,
              }}
            >
              {c === "NG" ? t("mobile.settings.ng") : t("mobile.settings.gh")}
            </Text>
          </Pressable>
        ))}
      </View>

      <PrimaryButton
        label={t("mobile.settings.privacy")}
        onPress={() => void Linking.openURL(PRIVACY_URL)}
      />
      <PrimaryButton
        label={t("mobile.settings.terms")}
        onPress={() => void Linking.openURL(TERMS_URL)}
      />
      <PrimaryButton
        label={t("mobile.settings.cookies")}
        onPress={() => void Linking.openURL(COOKIES_URL)}
      />
      <PrimaryButton
        label={t("mobile.settings.aup")}
        onPress={() => void Linking.openURL(AUP_URL)}
      />
      <PrimaryButton
        label={t("mobile.settings.legal")}
        onPress={() => void Linking.openURL(LEGAL_URL)}
      />
      <PrimaryButton
        label={t("mobile.settings.support")}
        onPress={() => void Linking.openURL(SUPPORT_EMAIL)}
      />
      <PrimaryButton
        label={t("mobile.settings.signOut")}
        onPress={() => void logout()}
      />
    </Screen>
  );
}
