import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import { useAppConfig } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import {
  ErrorText,
  Field,
  Header,
  ListItem,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
} from "@/lib/ui";
import { colors, fonts, spacing } from "@/lib/theme";

export default function SupportScreen() {
  const config = useAppConfig();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [tickets, setTickets] = useState<
    Array<{ id: string; subject: string; status: string; createdAt: string }>
  >([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    const res = await mobileApi.listSupportTickets(userId);
    setTickets(res.items);
  }, []);

  useEffect(() => {
    void refresh().catch((err) =>
      setError(err instanceof Error ? err.message : "Load failed"),
    );
  }, [refresh]);

  async function create() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.createSupportTicket({
        userId,
        subject: subject.trim(),
        body: body.trim(),
      });
      setMessage(`Ticket ${res.ticket.id} · ${res.ticket.status}`);
      setSubject("");
      setBody("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header title="Support" onBack={() => router.back()} />
      <Panel soft>
        <View style={styles.hoursRow}>
          <View style={styles.hoursIc}>
            <Icon name="chat" color={colors.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.hoursTitle}>We're here</Text>
            <Muted>{config.supportHours}</Muted>
          </View>
        </View>
      </Panel>

      <Text style={styles.section}>New ticket</Text>
      <Field value={subject} onChangeText={setSubject} placeholder="Subject" />
      <Field
        value={body}
        onChangeText={setBody}
        placeholder="How can we help?"
        multiline
        style={{ minHeight: 100, textAlignVertical: "top" }}
      />
      <PrimaryButton
        label="Submit ticket"
        busy={busy}
        disabled={!subject.trim() || !body.trim()}
        onPress={() => void create()}
      />
      <OkText>{message}</OkText>

      {tickets.length ? <Text style={styles.section}>Your tickets</Text> : null}
      {tickets.map((t) => (
        <ListItem
          key={t.id}
          icon={
            <View style={styles.ticketIc}>
              <Icon name="ticket" color={colors.ink} />
            </View>
          }
          title={t.subject}
          subtitle={`${t.status} · ${new Date(t.createdAt).toLocaleString()}`}
        />
      ))}
      <ErrorText>{error}</ErrorText>

      <Pressable style={styles.faq} onPress={() => router.push("/security")}>
        <Icon name="help" color={colors.brand} />
        <Text style={styles.faqText}>Security & FAQs</Text>
        <Icon name="right" color={colors.muted} size={16} />
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hoursRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  hoursIc: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  hoursTitle: {
    color: colors.ink,
    fontWeight: "700",
    fontFamily: fonts.textBold,
    marginBottom: 2,
  },
  section: {
    marginTop: spacing.sm,
    color: colors.ink,
    fontWeight: "700",
    fontFamily: fonts.displaySemi,
    fontSize: 16,
  },
  ticketIc: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  faq: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 14,
  },
  faqText: {
    flex: 1,
    color: colors.ink,
    fontFamily: fonts.textSemi,
    fontWeight: "600",
  },
});
