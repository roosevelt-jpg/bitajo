import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { t, useAppConfig } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { Field, Header, Muted, Pill, Toast } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

type Msg = { id: string; from: "agent" | "me"; text: string };

const STARTER: Msg[] = [
  { id: "1", from: "agent", text: "Hi Ada, how can we help?" },
  {
    id: "2",
    from: "me",
    text: "My Amazon card trade is still pending.",
  },
  {
    id: "3",
    from: "agent",
    text: "Trade GC-4471 is with a reviewer. You'll be paid within 10 minutes.",
  },
];

export default function SupportScreen() {
  const config = useAppConfig();
  const [msgs, setMsgs] = useState<Msg[]>(STARTER);
  const [draft, setDraft] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const chips = [
    t("mobile.support.chip.withdrawal"),
    t("mobile.support.chip.network"),
    t("mobile.support.chip.card"),
  ];

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMsgs((m) => [...m, { id: `m-${Date.now()}`, from: "me", text: trimmed }]);
    setDraft("");
    setToast(t("mobile.support.sent"));
    setTimeout(() => setToast(null), 1600);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={{ flex: 1 }}>
        <View style={styles.head}>
          <Header title={t("mobile.support.title")} onBack={() => router.back()} />
          <Muted>{t("mobile.support.hours", { hours: config.supportHours })}</Muted>
        </View>
        <ScrollView contentContainerStyle={styles.thread}>
          <Text style={styles.day}>{t("mobile.support.today")}</Text>
          {msgs.map((m) => (
            <View
              key={m.id}
              style={[styles.bubble, m.from === "me" ? styles.me : styles.agent]}
            >
              <Text style={[styles.bubbleT, m.from === "me" && { color: "#fff" }]}>
                {m.text}
              </Text>
            </View>
          ))}
          <View style={styles.chips}>
            {chips.map((c) => (
              <Pill key={c} label={c} onPress={() => send(c)} />
            ))}
          </View>
        </ScrollView>
        <View style={styles.composer}>
          <Pressable style={styles.attach} accessibilityLabel="Attach">
            <Icon name="plus" color={colors.ink} />
          </Pressable>
          <Field
            value={draft}
            onChangeText={setDraft}
            placeholder={t("mobile.support.message")}
            style={{ flex: 1, marginBottom: 0 }}
          />
          <Pressable style={styles.send} onPress={() => send(draft)}>
            <Text style={styles.sendT}>{t("mobile.support.send")}</Text>
          </Pressable>
        </View>
        <Toast message={toast} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: 4 },
  thread: {
    padding: spacing.lg,
    gap: 10,
    paddingBottom: 24,
    flexGrow: 1,
    justifyContent: "flex-end",
  },
  day: {
    textAlign: "center",
    color: colors.muted,
    fontFamily: fonts.text,
    fontSize: 12,
    marginBottom: 8,
  },
  bubble: {
    maxWidth: "80%",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
  },
  agent: {
    alignSelf: "flex-start",
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 4,
  },
  me: {
    alignSelf: "flex-end",
    backgroundColor: colors.brand,
    borderBottomRightRadius: 4,
  },
  bubbleT: { color: colors.ink, fontFamily: fonts.text, lineHeight: 20 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  composer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  attach: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  send: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  sendT: { color: colors.onBrand, fontWeight: "700", fontFamily: fonts.textBold },
});
