import { useState } from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Field,
  Header,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts } from "@/lib/theme";

export default function PaylinkNewScreen() {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"USD" | "NGN" | "USDT">("USD");
  const [flexible, setFlexible] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);

  async function shareUrl(link: string) {
    try {
      await Share.share({ message: link, url: link });
      setMessage(t("mobile.paylinkNew.shared"));
    } catch {
      setMessage(link);
    }
  }

  async function create() {
    const userId = getUserId();
    if (!userId) return;
    const value = Number(amount);
    if (!flexible && (!Number.isFinite(value) || value <= 0)) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.createCheckout({
        merchantUserId: userId,
        assetCode: currency === "NGN" ? "NGN" : currency === "USDT" ? "USDT" : "USD",
        amountMinor: String(Math.round((flexible ? 1 : value) * 100)),
        description: title.trim() || t("mobile.checkout.defaultDesc"),
        idempotencyKey: `paylink-${Date.now()}`,
      });
      const link = res.widgetUrl;
      setUrl(link);
      await shareUrl(link);
      router.replace("/paylinks");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.checkout.createFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title={t("mobile.paylinkNew.title")} onBack={() => router.back()} />
      <Field
        value={title}
        onChangeText={setTitle}
        placeholder={t("mobile.paylinkNew.titlePh")}
      />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Field
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            placeholder={t("mobile.paylinkNew.amountPh")}
            editable={!flexible}
          />
        </View>
        <View style={styles.currencies}>
          {(["USD", "NGN", "USDT"] as const).map((c) => (
            <Pressable key={c} onPress={() => setCurrency(c)} style={styles.curBtn}>
              <Text
                style={{
                  color: currency === c ? colors.brand : colors.muted,
                  fontWeight: "700",
                }}
              >
                {c}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Pressable style={styles.check} onPress={() => setFlexible((v) => !v)}>
        <View style={[styles.box, flexible && styles.boxOn]} />
        <Muted>{t("mobile.paylinkNew.flexible")}</Muted>
      </Pressable>
      {url ? (
        <Panel soft style={styles.urlRow}>
          <Text style={styles.url} numberOfLines={2}>
            {url}
          </Text>
          <Pressable onPress={() => void shareUrl(url)}>
            <Text style={styles.copy}>{t("mobile.paylinkNew.share")}</Text>
          </Pressable>
        </Panel>
      ) : null}
      <PrimaryButton
        label={t("mobile.paylinkNew.cta")}
        busy={busy}
        disabled={!flexible && !amount.trim()}
        onPress={() => void create()}
      />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  currencies: { gap: 6, paddingTop: 12 },
  curBtn: { paddingVertical: 4 },
  check: { flexDirection: "row", alignItems: "center", gap: 10 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.line,
  },
  boxOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  urlRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  url: { flex: 1, fontFamily: fonts.text, color: colors.ink, fontSize: 13 },
  copy: {
    color: colors.brand,
    fontWeight: "700",
    fontFamily: fonts.textBold,
    padding: 8,
  },
});
