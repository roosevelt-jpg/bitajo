import { useState } from "react";
import { Share, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { getAsset } from "@/lib/assets";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { QRCode } from "@/lib/QRCode";
import { Button, Header, Muted, Panel, Screen, Segmented } from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

const NETWORKS = ["TRC20", "ERC20", "BEP20", "SOL"] as const;

const ADDR: Record<(typeof NETWORKS)[number], string> = {
  TRC20: "TLs8Qm1v4Rz9xYkP2fJbN6wC3eHd7aGuTq",
  ERC20: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  BEP20: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  SOL: "7EqQdEULxWcraVx3mXKFjc84LhCkMGZCkRuDvJHXsjfY",
};

export default function ReceiveScreen() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const asset = getAsset(symbol ?? "USDT");
  const [network, setNetwork] = useState<(typeof NETWORKS)[number]>("TRC20");
  const address = ADDR[network];
  const [copied, setCopied] = useState(false);

  return (
    <Screen>
      <Header
        title={t("mobile.receive.title", { symbol: asset.symbol })}
        onBack={() => router.back()}
      />
      <Segmented
        options={[...NETWORKS]}
        value={network}
        onChange={(v) => {
          setNetwork(v as (typeof NETWORKS)[number]);
          setCopied(false);
        }}
      />
      <Panel style={styles.qrCard}>
        <QRCode value={`${asset.symbol}:${network}:${address}`} size={210} />
      </Panel>
      <Text style={styles.addr} selectable>
        {address}
      </Text>
      <View style={styles.actions}>
        <Button
          label={copied ? t("mobile.receive.copied") : t("mobile.receive.copy")}
          icon="copy"
          variant="primary"
          onPress={() => {
            setCopied(true);
            void Share.share({ message: address });
          }}
        />
        <Button
          label={t("mobile.receive.share")}
          icon="send"
          variant="ghost"
          onPress={() => void Share.share({ message: `${asset.symbol} ${network}: ${address}` })}
        />
      </View>
      <View style={styles.warn}>
        <Icon name="alert" color={colors.warn} size={16} />
        <Muted>
          {t("mobile.receive.warn", { symbol: asset.symbol, network })}
        </Muted>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  qrCard: { alignItems: "center", paddingVertical: spacing.lg },
  addr: {
    textAlign: "center",
    color: colors.ink,
    fontFamily: fonts.textSemi,
    fontWeight: "600",
    fontSize: 13,
  },
  actions: { flexDirection: "row", gap: 10, justifyContent: "center" },
  warn: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
});
