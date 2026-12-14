import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { Icon } from "@/lib/Icon";
import { PinConfirmSheet } from "@/lib/pin";
import {
  Banner,
  ErrorText,
  Field,
  Header,
  Muted,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

const ASSETS = ["USDT", "BTC", "ETH", "USDC"] as const;
const NETWORKS = ["TRC20", "ERC20", "BEP20"] as const;

export default function SendCryptoScreen() {
  const params = useLocalSearchParams<{ address?: string }>();
  const [asset, setAsset] = useState<(typeof ASSETS)[number]>("USDT");
  const [network, setNetwork] = useState<(typeof NETWORKS)[number]>("TRC20");
  const [address, setAddress] = useState(params.address ?? "TQ7m9p3xKfX2bL8sYw4v");
  const [amount, setAmount] = useState("200");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const fee = asset === "BTC" || asset === "ETH" ? 0.0001 : 1;
  const sendAmt = Number(amount) || 0;
  const theyGet = Math.max(0, sendAmt - fee);

  async function send(pin: string) {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setPinOpen(false);
    setError(null);
    try {
      const scale = asset === "BTC" || asset === "ETH" ? 1e8 : 1e6;
      const res = await mobileApi.cryptoWithdraw({
        userId,
        assetCode: asset,
        amountMinor: String(Math.round(sendAmt * scale)),
        destinationAddress: address.trim(),
        network,
        pin,
        idempotencyKey: `m-sc-${Date.now()}`,
      });
      router.replace({
        pathname: "/success",
        params: {
          title: t("mobile.send.crypto.success"),
          body: `${theyGet} ${asset} · ${res.withdrawal.status}`,
          receipt: `/receipt/BTJ-${Date.now()}`,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.send.crypto.failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title={t("mobile.send.crypto.title")} onBack={() => router.back()} />
      <View style={styles.g2}>
        <View style={{ flex: 1 }}>
          <Muted>{t("mobile.send.crypto.asset")}</Muted>
          {ASSETS.map((a) => (
            <Pressable
              key={a}
              style={[styles.choice, asset === a && styles.choiceOn]}
              onPress={() => setAsset(a)}
            >
              <Text style={styles.choiceT}>{a}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ flex: 1 }}>
          <Muted>{t("mobile.send.crypto.network")}</Muted>
          {NETWORKS.map((n) => (
            <Pressable
              key={n}
              style={[styles.choice, network === n && styles.choiceOn]}
              onPress={() => setNetwork(n)}
            >
              <Text style={styles.choiceT}>{n}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Muted>{t("mobile.send.crypto.address")}</Muted>
      <View style={styles.addrRow}>
        <Field
          value={address}
          onChangeText={setAddress}
          autoCapitalize="none"
          style={{ flex: 1, borderWidth: 0 }}
          placeholder={t("mobile.send.crypto.addressPh")}
        />
        <Pressable style={styles.scan} onPress={() => router.push("/scan")} accessibilityLabel="Scan">
          <Icon name="qr" color={colors.ink} />
        </Pressable>
      </View>
      <Field
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder={t("mobile.send.crypto.amount")}
      />
      <Banner title={t("mobile.send.crypto.warn")} tone="warn" />
      <Panel soft>
        <Row label={t("mobile.send.crypto.fee")} value={`${fee} ${asset}`} />
        <Row label={t("mobile.send.crypto.theyGet")} value={`${theyGet} ${asset}`} />
      </Panel>
      <PrimaryButton
        label={t("mobile.send.crypto.cta")}
        busy={busy}
        disabled={!address.trim() || sendAmt <= 0}
        onPress={() => setPinOpen(true)}
      />
      <ErrorText>{error}</ErrorText>
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={t("mobile.send.crypto.pinSub", {
          amount: sendAmt,
          asset,
          network,
        })}
        onCancel={() => setPinOpen(false)}
        onConfirm={(pin) => void send(pin)}
      />
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowL}>{label}</Text>
      <Text style={styles.rowV}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  g2: { flexDirection: "row", gap: 12 },
  choice: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 12,
    marginTop: 6,
  },
  choiceOn: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  choiceT: { color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600" },
  addrRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingRight: 4,
  },
  scan: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  rowL: { color: colors.muted, fontFamily: fonts.text },
  rowV: { color: colors.ink, fontWeight: "700", fontFamily: fonts.textSemi },
});
