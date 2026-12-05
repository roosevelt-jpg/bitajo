import { useState } from "react";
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

  async function onLogin() {
    setBusy(true);
    setError(null);
    try {
      const session = await mobileApi.login(email.trim(), password, "expo-device");
      const id = userIdFromToken(session.accessToken);
      if (!id) throw new Error("Invalid token");
      setSession(session.accessToken, id);
      router.replace("/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  if (getUserId()) {
    router.replace("/home");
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
      <Pressable style={styles.btn} onPress={() => void onLogin()} disabled={busy}>
        {busy ? <ActivityIndicator color="#0B1C1F" /> : <Text style={styles.btnText}>Sign in</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, padding: 24, justifyContent: "center", gap: 12 },
  brand: { color: "#D2B48C", fontSize: 36, fontWeight: "700" },
  sub: { color: "#9bb0b3", marginBottom: 16 },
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
  btnText: { color: "#0B1C1F", fontWeight: "700" },
  error: { color: "#ff8f8f" },
});
