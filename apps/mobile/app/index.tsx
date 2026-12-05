import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { getUserId, mobileApi, setSession } from "@/lib/api";
import {
  biometricsAvailable,
  enableBiometricUnlock,
  unlockWithBiometrics,
} from "@/lib/biometrics";
import { saveSecureSession } from "@/lib/secure-session";
import { registerForPushNotificationsAsync } from "@/lib/push";

function userIdFromToken(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]!));
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [bioReady, setBioReady] = useState(false);
  const [pushNote, setPushNote] = useState<string | null>(null);

  const finishLogin = useCallback(async (accessToken: string, userId: string, refreshToken?: string) => {
    setSession(accessToken, userId);
    await saveSecureSession({ accessToken, refreshToken, userId });
    const push = await registerForPushNotificationsAsync();
    if (push.token) setPushNote(`Push ready · ${push.token.slice(0, 18)}…`);
    else if (push.status === "unsupported") setPushNote("Push needs a physical device");
    router.replace("/home");
  }, []);

  useEffect(() => {
    void (async () => {
      const avail = await biometricsAvailable();
      setBioReady(avail.hardware && avail.enrolled);
      if (getUserId()) {
        router.replace("/home");
        return;
      }
      // Soft attempt biometric unlock if a secure session exists
      const unlocked = await unlockWithBiometrics();
      if (unlocked) {
        await finishLogin(unlocked.accessToken, unlocked.userId);
      }
    })();
  }, [finishLogin]);

  async function onLogin() {
    setBusy(true);
    setError(null);
    try {
      const session = await mobileApi.login(email.trim(), password, "expo-device");
      const id = userIdFromToken(session.accessToken);
      if (!id) throw new Error("Invalid token");
      await finishLogin(session.accessToken, id, session.refreshToken);
      if (bioReady) {
        await enableBiometricUnlock();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  async function onBiometric() {
    setBusy(true);
    setError(null);
    try {
      const unlocked = await unlockWithBiometrics();
      if (!unlocked) throw new Error("Biometric unlock cancelled or unavailable");
      await finishLogin(unlocked.accessToken, unlocked.userId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Biometric unlock failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.shell}>
      <Text style={styles.brand}>Bitajo</Text>
      <Text style={styles.sub}>Ghana + Nigeria wallet</Text>
      <TextInput
        style={styles.input}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="Email"
        placeholderTextColor="#7a8a8c"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        secureTextEntry
        placeholder="Password"
        placeholderTextColor="#7a8a8c"
        value={password}
        onChangeText={setPassword}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {pushNote ? <Text style={styles.muted}>{pushNote}</Text> : null}
      <Pressable style={styles.btn} onPress={() => void onLogin()} disabled={busy}>
        {busy ? (
          <ActivityIndicator color="#0B1C1F" />
        ) : (
          <Text style={styles.btnText}>Sign in</Text>
        )}
      </Pressable>
      {bioReady ? (
        <Pressable style={styles.btnGhost} onPress={() => void onBiometric()} disabled={busy}>
          <Text style={styles.link}>Unlock with biometrics</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, padding: 24, justifyContent: "center", gap: 12 },
  brand: { color: "#D2B48C", fontSize: 36, fontWeight: "700" },
  sub: { color: "#9bb0b3", marginBottom: 16 },
  muted: { color: "#9bb0b3", fontSize: 12 },
  input: {
    borderWidth: 1,
    borderColor: "#1f3336",
    borderRadius: 10,
    padding: 14,
    color: "#f2f7f7",
    backgroundColor: "#122628",
  },
  btn: {
    marginTop: 8,
    backgroundColor: "#3DDC97",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  btnGhost: { padding: 12, alignItems: "center" },
  btnText: { color: "#0B1C1F", fontWeight: "700" },
  link: { color: "#3DDC97", fontWeight: "600" },
  error: { color: "#ff8f8f" },
});
