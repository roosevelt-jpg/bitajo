import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { getDeviceFingerprint } from "@/lib/device";
import { authenticateSensitive } from "@/lib/biometrics";
import { Avatar } from "@/lib/ui";
import { Icon } from "@/lib/Icon";
import { PinConfirmSheet, Keypad } from "@/lib/pin";
import {
  ErrorText,
  Field,
  Header,
  Muted,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function SendTagScreen() {
  const params = useLocalSearchParams<{ tag?: string }>();
  const [tag, setTag] = useState(params.tag ?? "");
  const [resolved, setResolved] = useState<{ name: string; email: string } | null>(null);
  const [amount, setAmount] = useState("0");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [presenceToken, setPresenceToken] = useState<string | null>(null);

  async function lookup() {
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.transferLookup(tag.trim());
      setResolved({ name: res.email.split("@")[0] ?? tag, email: res.email });
    } catch (err) {
      setResolved(null);
      setError(err instanceof Error ? err.message : t("mobile.send.tag.lookupFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function preparePresence() {
    const userId = getUserId();
    if (!userId) return;
    const choice = await new Promise<"face" | "voice" | null>((resolve) => {
      Alert.alert("Confirm it's you", undefined, [
        { text: "Face", onPress: () => resolve("face") },
        { text: "Voice", onPress: () => resolve("voice") },
        { text: "Cancel", style: "cancel", onPress: () => resolve(null) },
      ]);
    });
    if (!choice) return;
    if (choice === "face") {
      const ok = await authenticateSensitive("Scan face to send");
      if (!ok) {
        setError("Face confirmation failed");
        return;
      }
    } else {
      const ok = await authenticateSensitive("Speak to confirm send");
      if (!ok) {
        setError("Voice confirmation failed");
        return;
      }
    }
    const deviceFingerprint = await getDeviceFingerprint();
    const attested = await mobileApi.attestPresence({
      userId,
      method: choice,
      deviceFingerprint,
    });
    setPresenceToken(attested.presenceToken);
    setPinOpen(true);
  }

  async function send(pin: string) {
    const userId = getUserId();
    if (!userId || !presenceToken) return;
    setBusy(true);
    setPinOpen(false);
    setError(null);
    try {
      const deviceFingerprint = await getDeviceFingerprint();
      const res = await mobileApi.transferSend({
        userId,
        toHandle: tag.trim(),
        assetCode: "USDT",
        amountMinor: String(Math.round(Number(amount) * 100)),
        pin,
        memo: note.trim() || undefined,
        idempotencyKey: `m-tag-${Date.now()}`,
        presenceToken,
        deviceFingerprint,
      });
      setPresenceToken(null);
      router.replace({
        pathname: "/success",
        params: {
          title: t("mobile.send.tag.success"),
          body: `${amount} USDT · ${res.transfer.status}`,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.send.tag.sendFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title={t("mobile.send.tag.title")} onBack={() => router.back()} />
      <View style={styles.tagRow}>
        <Text style={styles.addon}>@</Text>
        <Field
          value={tag}
          onChangeText={setTag}
          autoCapitalize="none"
          style={{ flex: 1, borderWidth: 0 }}
          onEndEditing={() => void lookup()}
        />
      </View>
      {resolved ? (
        <Panel soft style={styles.person}>
          <Avatar initials={resolved.name.slice(0, 2).toUpperCase()} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{resolved.name}</Text>
            <View style={styles.verified}>
              <Icon name="check" size={14} color={colors.up} />
              <Text style={styles.verifiedText}>{t("mobile.send.tag.verified")}</Text>
            </View>
          </View>
        </Panel>
      ) : null}
      <Text style={styles.amount}>{amount || "0"}</Text>
      <Muted>{t("mobile.send.tag.asset")}</Muted>
      <Field
        value={note}
        onChangeText={setNote}
        placeholder={t("mobile.send.tag.note")}
      />
      <Keypad
        onDigit={(d) => setAmount((a) => (a === "0" ? d : a + d).slice(0, 10))}
        onDelete={() => setAmount((a) => a.slice(0, -1) || "0")}
      />
      <PrimaryButton
        label={t("mobile.send.tag.cta")}
        busy={busy}
        disabled={!resolved || !Number(amount)}
        onPress={() => void preparePresence()}
      />
      <ErrorText>{error}</ErrorText>
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.send.tag.pinTitle")}
        subtitle={t("mobile.send.tag.pinSub", { amount, tag })}
        onCancel={() => setPinOpen(false)}
        onConfirm={(pin) => void send(pin)}
        faceId={() => void preparePresence()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tagRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  addon: { fontWeight: "700", color: colors.muted, fontFamily: fonts.textBold, fontSize: 18 },
  person: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textBold },
  verified: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  verifiedText: { color: colors.up, fontFamily: fonts.textSemi, fontSize: 12 },
  amount: {
    textAlign: "center",
    fontSize: 40,
    fontWeight: "800",
    color: colors.ink,
    fontFamily: fonts.displayExtra,
    marginTop: spacing.md,
  },
});
