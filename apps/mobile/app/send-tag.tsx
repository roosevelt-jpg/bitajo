import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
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
  const [tag, setTag] = useState(params.tag ?? "tundeb");
  const [resolved, setResolved] = useState<{ name: string; email: string } | null>({
    name: "Tunde Bakare",
    email: "verified",
  });
  const [amount, setAmount] = useState("50");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);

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

  async function send(pin: string) {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setPinOpen(false);
    setError(null);
    try {
      const res = await mobileApi.transferSend({
        userId,
        toHandle: tag.trim(),
        assetCode: "USDT",
        amountMinor: String(Math.round(Number(amount) * 100)),
        pin,
        memo: note.trim() || undefined,
        idempotencyKey: `m-tag-${Date.now()}`,
      });
      router.replace({
        pathname: "/success",
        params: {
          title: t("mobile.send.tag.success"),
          body: `${amount} USDT to @${tag} · ${res.transfer.status}${note ? ` · ${note}` : ""}`,
          receipt: `/receipt/BTJ-${Date.now()}`,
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
        onPress={() => setPinOpen(true)}
      />
      <ErrorText>{error}</ErrorText>
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.send.tag.pinTitle")}
        subtitle={t("mobile.send.tag.pinSub", { amount, tag })}
        onCancel={() => setPinOpen(false)}
        onConfirm={(pin) => void send(pin)}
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
