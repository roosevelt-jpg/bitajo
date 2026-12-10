import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import {
  Button,
  ErrorText,
  Field,
  Header,
  OkText,
  Panel,
  Screen,
} from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

export default function CardSettingsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [online, setOnline] = useState(true);
  const [atm, setAtm] = useState(true);
  const [alerts, setAlerts] = useState(true);
  const [limit, setLimit] = useState("1000");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const userId = getUserId();
    if (!userId || !id) {
      setError(t("mobile.cards.settings.pick"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.setCardControls({
        userId,
        cardId: id,
        monthlyLimitMinor: String(Math.round(Number(limit) * 100)),
        onlineEnabled: online,
        atmEnabled: atm,
      });
      setMessage(
        `Saved · monthly ${res.card.monthlyLimitMinor}${alerts ? " · alerts on" : ""}`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("mobile.cards.settings.saveFailed"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title={t("mobile.cards.settings.title")} onBack={() => router.back()} />
      <Panel soft>
        <Toggle
          label={t("mobile.cards.settings.online")}
          value={online}
          onChange={setOnline}
        />
        <Toggle
          label={t("mobile.cards.settings.atm")}
          value={atm}
          onChange={setAtm}
        />
        <Toggle
          label={t("mobile.cards.settings.alerts")}
          value={alerts}
          onChange={setAlerts}
        />
      </Panel>
      <Field
        value={limit}
        onChangeText={setLimit}
        keyboardType="number-pad"
        placeholder={t("mobile.cards.settings.limitPh")}
      />
      <Button
        label={t("mobile.cards.settings.save")}
        block
        busy={busy}
        onPress={() => void save()}
      />
      <Button
        label={t("mobile.cards.settings.changePin")}
        variant="ghost"
        block
        onPress={() => undefined}
      />
      <Button
        label={t("mobile.cards.settings.terminate")}
        variant="danger"
        block
        onPress={() =>
          router.replace({
            pathname: "/success",
            params: {
              title: t("mobile.cards.settings.terminated"),
              body: `Balance moved to USD wallet${id ? ` · ${id.slice(0, 8)}` : ""}`,
            },
          })
        }
      />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Pressable style={styles.row} onPress={() => onChange(!value)}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.track, value && styles.trackOn]}>
        <View style={[styles.thumb, value && styles.thumbOn]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  label: { color: colors.ink, fontFamily: fonts.textSemi, fontWeight: "600", flex: 1 },
  track: {
    width: 48,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.surface2,
    padding: 3,
    justifyContent: "center",
  },
  trackOn: { backgroundColor: colors.brand },
  thumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.bg },
  thumbOn: { alignSelf: "flex-end" },
});
