import { useState } from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { getAsset } from "@/lib/assets";
import { Icon } from "@/lib/Icon";
import { Button, Header, Muted, Panel, Screen } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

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
      <Header title={`Receive ${asset.symbol}`} onBack={() => router.back()} />
      <View style={styles.seg}>
        {NETWORKS.map((n) => (
          <Pressable
            key={n}
            onPress={() => {
              setNetwork(n);
              setCopied(false);
            }}
            style={[styles.segBtn, network === n && styles.segOn]}
          >
            <Text style={[styles.segText, network === n && { color: colors.brand }]}>{n}</Text>
          </Pressable>
        ))}
      </View>
      <Panel style={styles.qrCard}>
        <View style={styles.qr}>
          {Array.from({ length: 11 }).map((_, row) => (
            <View key={row} style={styles.qrRow}>
              {Array.from({ length: 11 }).map((__, col) => {
                const on = (row * 3 + col * 7 + network.length) % 5 !== 0;
                return <View key={col} style={[styles.qrCell, on && styles.qrOn]} />;
              })}
            </View>
          ))}
        </View>
      </Panel>
      <Text style={styles.addr} selectable>
        {address}
      </Text>
      <View style={styles.actions}>
        <Button
          label={copied ? "Copied" : "Copy"}
          icon="copy"
          variant="primary"
          onPress={() => {
            setCopied(true);
            void Share.share({ message: address });
          }}
        />
        <Button
          label="Share"
          icon="send"
          variant="ghost"
          onPress={() => void Share.share({ message: `${asset.symbol} ${network}: ${address}` })}
        />
      </View>
      <View style={styles.warn}>
        <Icon name="alert" color={colors.warn} size={16} />
        <Muted>{`Only send ${asset.symbol} on ${network}. Minimum 5 ${asset.symbol}.`}</Muted>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "center" },
  segBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.brandSoft },
  segText: { color: colors.muted, fontWeight: "700", fontFamily: fonts.textBold, fontSize: 12 },
  qrCard: { alignItems: "center", paddingVertical: spacing.lg },
  qr: {
    width: 210,
    height: 210,
    backgroundColor: colors.bg,
    padding: 10,
    gap: 2,
    justifyContent: "center",
  },
  qrRow: { flexDirection: "row", gap: 2, justifyContent: "center" },
  qrCell: { width: 14, height: 14, backgroundColor: colors.surface2 },
  qrOn: { backgroundColor: colors.ink },
  addr: {
    textAlign: "center",
    fontWeight: "600",
    fontFamily: fonts.textSemi,
    color: colors.ink,
    marginVertical: spacing.sm,
  },
  actions: { flexDirection: "row", gap: 10 },
  warn: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    backgroundColor: colors.warnSoft,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
});
