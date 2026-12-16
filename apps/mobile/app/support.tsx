import { useCallback, useEffect, useState } from "react";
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
import { mobileApi } from "@/lib/api";
import { t, useAppConfig } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { Icon } from "@/lib/Icon";
import { ErrorText, Field, Header, Muted, Pill, Toast } from "@/lib/ui";
import { colors, fonts, radius, spacing } from "@/lib/theme";

type Msg = { id: string; from: "agent" | "me"; text: string };

export default function SupportScreen() {
  const config = useAppConfig();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const chips = [
    t("mobile.support.chip.withdrawal"),
    t("mobile.support.chip.network"),
    t("mobile.support.chip.card"),
  ];

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    try {
      const res = await mobileApi.listSupportTickets(userId);
      setMsgs(
        (res.items ?? []).flatMap((ticket) => [
          {
            id: `${ticket.id}-me`,
            from: "me" as const,
            text: `${ticket.subject}: ${ticket.status}`,
          },
        ]),
      );
    } catch {
      // keep local thread
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userId = getUserId();
    setDraft("");
    setMsgs((m) => [...m, { id: `m-${Date.now()}`, from: "me", text: trimmed }]);
    if (!userId) return;
    try {
      const wantsPerson = /(human|person|someone|agent)/i.test(trimmed);
      if (wantsPerson) {
        await mobileApi.assistantEscalate(userId, trimmed, trimmed);
        setMsgs((m) => [
          ...m,
          { id: `ai-${Date.now()}`, from: "agent", text: "A person has this conversation and will reply here." },
        ]);
      } else {
        const result = await mobileApi.assistantAsk(userId, trimmed);
        setMsgs((m) => [...m, { id: `ai-${Date.now()}`, from: "agent", text: result.answer }]);
      }
      setToast(t("mobile.support.sent"));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.support.ticketFailed"));
    } finally {
      setTimeout(() => setToast(null), 1600);
    }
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
          {msgs.length === 0 ? <Muted>{t("mobile.support.empty")}</Muted> : null}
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
              <Pill key={c} label={c} onPress={() => void send(c)} />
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
          <Pressable style={styles.send} onPress={() => void send(draft)}>
            <Text style={styles.sendT}>{t("mobile.support.send")}</Text>
          </Pressable>
        </View>
        <ErrorText>{error}</ErrorText>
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
    color: colors.muted,
    textAlign: "center",
    fontFamily: fonts.text,
    fontSize: 12,
  },
  bubble: {
    maxWidth: "82%",
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  agent: { alignSelf: "flex-start", backgroundColor: colors.surface },
  me: { alignSelf: "flex-end", backgroundColor: colors.brand },
  bubbleT: { color: colors.ink, fontFamily: fonts.text, lineHeight: 20 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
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
    borderRadius: 22,
    backgroundColor: colors.surface,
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
