import { useState } from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import {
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
  const [title, setTitle] = useState("Website build, 50% deposit");
  const [amount, setAmount] = useState("400");
  const [currency, setCurrency] = useState<"USD" | "NGN" | "USDT">("USD");
  const [flexible, setFlexible] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24);
  const url = `https://bitajo.me/ada/${slug || "link"}`;

  async function shareUrl() {
    try {
      await Share.share({ message: url, url });
      setMessage("Shared");
    } catch {
      setMessage(url);
    }
  }

  function create() {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      void shareUrl();
      router.replace("/paylinks");
    }, 350);
  }

  return (
    <Screen>
      <Header title="New pay link" onBack={() => router.back()} />
      <Field value={title} onChangeText={setTitle} placeholder="Title" />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Field
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            placeholder="Amount"
            editable={!flexible}
          />
        </View>
        <View style={styles.currencies}>
          {(["USD", "NGN", "USDT"] as const).map((c) => (
            <Pressable key={c} onPress={() => setCurrency(c)} style={styles.curBtn}>
              <Text style={{ color: currency === c ? colors.brand : colors.muted, fontWeight: "700" }}>
                {c}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Pressable style={styles.check} onPress={() => setFlexible((v) => !v)}>
        <View style={[styles.box, flexible && styles.boxOn]} />
        <Muted>Let payer choose amount</Muted>
      </Pressable>
      <Panel soft style={styles.urlRow}>
        <Text style={styles.url} numberOfLines={2}>
          {url}
        </Text>
        <Pressable onPress={() => void shareUrl()}>
          <Text style={styles.copy}>Share</Text>
        </Pressable>
      </Panel>
      <PrimaryButton label="Create and share" busy={busy} onPress={create} />
      <OkText>{message}</OkText>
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
