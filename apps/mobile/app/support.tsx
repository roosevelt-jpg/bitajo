import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Field,
  Muted,
  OkText,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { colors } from "@/lib/theme";

export default function SupportScreen() {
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
      <Title>Support</Title>
      <Muted>Open a ticket — agents follow up in ops.</Muted>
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
      {tickets.map((t) => (
        <View key={t.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Text style={{ color: colors.text, fontWeight: "600" }}>
            {t.subject} · {t.status}
          </Text>
          <Text style={{ color: colors.muted }}>
            {new Date(t.createdAt).toLocaleString()}
          </Text>
        </View>
      ))}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
