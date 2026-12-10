import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import {
  biometricsAvailable,
  enableBiometricUnlock,
} from "@/lib/biometrics";
import {
  isBiometricUnlockEnabled,
  setBiometricUnlockEnabled,
} from "@/lib/secure-session";
import {
  areBalancesHidden,
  hydratePrefs,
  setHideBalances as persistHideBalances,
  subscribePrefs,
} from "@/lib/prefs";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import {
  ErrorText,
  Header,
  ListItem,
  OkText,
  Panel,
  Screen,
  Switch,
  Toast,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

export default function SecurityScreen() {
  const [faceId, setFaceId] = useState(false);
  const [totp, setTotp] = useState(true);
  const [hideBalances, setHideBalances] = useState(areBalancesHidden());
  const [bioAvail, setBioAvail] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void hydratePrefs().then(() => setHideBalances(areBalancesHidden()));
    const unsub = subscribePrefs(() => setHideBalances(areBalancesHidden()));
    void (async () => {
      try {
        setFaceId(await isBiometricUnlockEnabled());
        const avail = await biometricsAvailable();
        setBioAvail(avail.hardware && avail.enrolled);
        const status = await mobileApi.pinStatus();
        setMessage(status.set ? t("mobile.security.pinSet") : t("mobile.security.pinUnset"));
      } catch {
        // ignore
      }
    })();
    return unsub;
  }, []);

  async function toggleFace(next: boolean) {
    setError(null);
    try {
      if (next) {
        if (!bioAvail) {
          setError(t("mobile.security.bio.unavailable"));
          return;
        }
        await enableBiometricUnlock();
        await setBiometricUnlockEnabled(true);
      } else {
        await setBiometricUnlockEnabled(false);
      }
      setFaceId(next);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("mobile.security.bio.failed"),
      );
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Header title={t("mobile.security.title")} onBack={() => router.back()} />
        <Panel soft>
          <ToggleRow
            label={t("mobile.security.faceId")}
            value={faceId}
            onChange={(v) => void toggleFace(v)}
          />
          <ToggleRow
            label={t("mobile.security.totp")}
            value={totp}
            onChange={setTotp}
          />
          <ToggleRow
            label={t("mobile.security.hideBalances")}
            value={hideBalances}
            onChange={(v) => {
              setHideBalances(v);
              void persistHideBalances(v);
            }}
          />
        </Panel>

        <ListItem
          title={t("mobile.security.changePin")}
          right={<Icon name="right" color={colors.muted} size={16} />}
          onPress={() => router.push("/create-pin")}
        />
        <ListItem
          title={t("mobile.security.changePassword")}
          right={<Icon name="right" color={colors.muted} size={16} />}
          onPress={() => router.push("/forgot")}
        />

        <Text style={styles.h3}>{t("mobile.security.devices")}</Text>
        <ListItem
          icon={
            <View style={styles.ic}>
              <Icon name="phone" color={colors.ink} />
            </View>
          }
          title={t("mobile.security.device.phone")}
          subtitle={t("mobile.security.device.phone.sub")}
          right={
            <View style={styles.pill}>
              <Text style={styles.pillT}>{t("mobile.security.active")}</Text>
            </View>
          }
        />
        <ListItem
          icon={
            <View style={styles.ic}>
              <Icon name="globe" color={colors.ink} />
            </View>
          }
          title={t("mobile.security.device.web")}
          subtitle={t("mobile.security.device.web.sub")}
          right={
            <Pressable
              onPress={() => {
                setToast(t("mobile.security.loggedOut"));
                setTimeout(() => setToast(null), 1600);
              }}
            >
              <Text style={styles.logout}>{t("mobile.security.logout")}</Text>
            </Pressable>
          }
        />
        <OkText>{message}</OkText>
        <ErrorText>{error}</ErrorText>
      </Screen>
      <Toast message={toast} />
    </View>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggle}>
      <Text style={styles.toggleL}>{label}</Text>
      <Switch value={value} onChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  toggleL: { color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600", flex: 1 },
  h3: {
    marginTop: spacing.md,
    fontSize: 18,
    fontWeight: "700",
    fontFamily: fonts.displaySemi,
    color: colors.ink,
  },
  ic: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    backgroundColor: colors.upSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillT: { color: colors.up, fontWeight: "700", fontFamily: fonts.textBold, fontSize: 12 },
  logout: { color: colors.brand, fontFamily: fonts.textSemi, fontWeight: "600" },
});
