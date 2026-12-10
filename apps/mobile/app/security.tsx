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
        setMessage(status.set ? "PIN is set" : "PIN not set yet");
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
          setError("Biometrics unavailable on this device");
          return;
        }
        await enableBiometricUnlock();
        await setBiometricUnlockEnabled(true);
      } else {
        await setBiometricUnlockEnabled(false);
      }
      setFaceId(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Biometrics failed");
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Header title="Security" onBack={() => router.back()} />
        <Panel soft>
          <ToggleRow
            label="Face ID"
            value={faceId}
            onChange={(v) => void toggleFace(v)}
          />
          <ToggleRow label="Two-factor (authenticator)" value={totp} onChange={setTotp} />
          <ToggleRow
            label="Hide balances on open"
            value={hideBalances}
            onChange={(v) => {
              setHideBalances(v);
              void persistHideBalances(v);
            }}
          />
        </Panel>

        <ListItem
          title="Change PIN"
          right={<Icon name="right" color={colors.muted} size={16} />}
          onPress={() => router.push("/create-pin")}
        />
        <ListItem
          title="Change password"
          right={<Icon name="right" color={colors.muted} size={16} />}
          onPress={() => router.push("/forgot")}
        />

        <Text style={styles.h3}>Devices</Text>
        <ListItem
          icon={
            <View style={styles.ic}>
              <Icon name="phone" color={colors.ink} />
            </View>
          }
          title="iPhone 15"
          subtitle="Lagos · this device"
          right={
            <View style={styles.pill}>
              <Text style={styles.pillT}>Active</Text>
            </View>
          }
        />
        <ListItem
          icon={
            <View style={styles.ic}>
              <Icon name="globe" color={colors.ink} />
            </View>
          }
          title="Chrome on Windows"
          subtitle="Lagos · yesterday"
          right={
            <Pressable
              onPress={() => {
                setToast("Logged out");
                setTimeout(() => setToast(null), 1600);
              }}
            >
              <Text style={styles.logout}>Log out</Text>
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
