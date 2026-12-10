import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { Icon } from "@/lib/Icon";
import { PinConfirmSheet } from "@/lib/pin";
import {
  ErrorText,
  Field,
  Header,
  Muted,
  Panel,
  Pill,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

const RATE = 1180;

export default function GiftcardSellScreen() {
  const { brand } = useLocalSearchParams<{ brand: string }>();
  const name = decodeURIComponent(brand ?? "Amazon");
  const [country, setCountry] = useState<"USA" | "UK">("USA");
  const [face, setFace] = useState("100");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const get = (Number(face) || 0) * RATE;

  async function submit(_pin: string) {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setPinOpen(false);
    setError(null);
    try {
      const res = await mobileApi.giftCardSell({
        userId,
        brand: name,
        faceValueMinor: String(Math.round(Number(face) * 100)),
        codeOrImageRef: code.trim() || `DEMO-${country}-${Date.now()}`,
        idempotencyKey: `m-gc-${Date.now()}`,
      });
      router.replace({
        pathname: "/success",
        params: {
          title: "Card submitted",
          body: `${name} $${face} · ${res.order.status} · est. ₦${get.toLocaleString()}`,
          receipt: "/gift-cards",
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submit failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title={name} onBack={() => router.back()} />
      <View style={styles.row}>
        {(["USA", "UK"] as const).map((c) => (
          <Pill key={c} label={c} active={country === c} onPress={() => setCountry(c)} />
        ))}
      </View>
      <Muted>{`Country: ${country} · E-code`}</Muted>
      <Field
        value={face}
        onChangeText={setFace}
        keyboardType="decimal-pad"
        placeholder="Card value"
      />
      <Field
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        placeholder="XXXX-XXXXXX-XXXX"
      />
      <View style={styles.drop}>
        <Icon name="camera" size={28} color={colors.muted} />
        <Text style={styles.dropT}>Add card photos</Text>
        <Muted>Front and back</Muted>
      </View>
      <Panel soft>
        <Row label="Rate" value={`₦${RATE.toLocaleString()} / $`} />
        <Row label="You get" value={`₦${get.toLocaleString()}`} big />
      </Panel>
      <PrimaryButton
        label="Submit card"
        busy={busy}
        disabled={!Number(face)}
        onPress={() => setPinOpen(true)}
      />
      <ErrorText>{error}</ErrorText>
      <PinConfirmSheet
        visible={pinOpen}
        title="Confirm with PIN"
        subtitle={`Sell ${name} $${face}`}
        onCancel={() => setPinOpen(false)}
        onConfirm={(pin) => void submit(pin)}
      />
    </Screen>
  );
}

function Row({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <View style={styles.kv}>
      <Text style={styles.kvL}>{label}</Text>
      <Text style={[styles.kvV, big && { fontSize: 20 }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  drop: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: "center",
    gap: 6,
  },
  dropT: { fontWeight: "700", fontFamily: fonts.textBold, color: colors.ink },
  kv: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  kvL: { color: colors.muted, fontFamily: fonts.text },
  kvV: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textSemi },
});
