import { useState } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getDeviceFingerprint } from "@/lib/device";
import { getUserId } from "@/lib/session";
import { loadSecureSession } from "@/lib/secure-session";
import { savePairIntent } from "@/lib/pair-intent";
import { Button, ErrorText, Muted, Screen, Title } from "@/lib/ui";

export default function PairScreen() {
  const params = useLocalSearchParams<{ id?: string; s?: string; p?: string }>();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const userId = getUserId();
      if (!userId) {
        if (params.id && params.s) savePairIntent(String(params.id), String(params.s));
        router.replace(params.p === "signup" ? "/signup" : "/login");
        return;
      }
      const session = await loadSecureSession();
      if (!params.id || !params.s) throw new Error("Pairing link incomplete");
      if (!session?.accessToken) throw new Error("Sign in on this phone first");
      await getDeviceFingerprint();
      await mobileApi.completePairing({
        id: String(params.id),
        secret: String(params.s),
        userId,
        idToken: session.accessToken,
        refreshToken: session.refreshToken ?? undefined,
      });
      setOk("Computer signed in. You can go back to that screen.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pairing failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Approve this computer</Title>
      <Muted>Confirm to register this phone and sign in the browser that showed the QR code.</Muted>
      {error ? <ErrorText>{error}</ErrorText> : null}
      {ok ? <Text>{ok}</Text> : null}
      <View style={{ marginTop: 16 }}>
        <Button label={busy ? "Confirming…" : "Confirm pairing"} onPress={() => void confirm()} />
      </View>
    </Screen>
  );
}
