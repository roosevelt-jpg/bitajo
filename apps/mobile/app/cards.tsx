import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { getUserId, mobileApi } from "@/lib/api";

export default function CardsScreen() {
  const [cards, setCards] = useState<
    Array<{ id: string; last4: string; status: string }>
  >([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) {
      setError("Sign in first");
      return;
    }
    try {
      const res = await mobileApi.listCards(userId);
      setCards(res.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load cards");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function issue() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.issueCard(userId);
      setMessage(`Issued ·••${res.card.last4} (${res.card.status})`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Issue failed");
    } finally {
      setBusy(false);
    }
  }

  async function freeze(cardId: string, status: string) {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    try {
      const shouldFreeze = status !== "FROZEN";
      const res = await mobileApi.freezeCard(userId, cardId, shouldFreeze);
      setMessage(`Card ·••${res.card.last4} → ${res.card.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Freeze failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.shell}>
      <Text style={styles.title}>Cards</Text>
      <Text style={styles.muted}>Virtual USD cards (Lithic when live; mock default).</Text>
      <Pressable style={styles.btn} onPress={() => void issue()} disabled={busy}>
        <Text style={styles.btnText}>{busy ? "…" : "Issue card"}</Text>
      </Pressable>
      {cards.map((c) => (
        <View key={c.id} style={styles.card}>
          <Text style={styles.cardTitle}>···· {c.last4} · USD</Text>
          <Text style={styles.muted}>{c.status}</Text>
          <Pressable onPress={() => void freeze(c.id, c.status)} disabled={busy}>
            <Text style={styles.link}>
              {c.status === "FROZEN" ? "Unfreeze" : "Freeze"}
            </Text>
          </Pressable>
        </View>
      ))}
      {cards.length === 0 ? <Text style={styles.muted}>No cards yet</Text> : null}
      {message ? <Text style={styles.ok}>{message}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, padding: 24, gap: 12 },
  title: { color: "#D2B48C", fontSize: 24, fontWeight: "700", marginTop: 24 },
  muted: { color: "#9bb0b3" },
  btn: {
    backgroundColor: "#3DDC97",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  btnText: { color: "#0B1C1F", fontWeight: "700" },
  card: {
    borderWidth: 1,
    borderColor: "#1f3336",
    borderRadius: 12,
    padding: 14,
    gap: 6,
    backgroundColor: "#122628",
  },
  cardTitle: { color: "#f2f7f7", fontWeight: "700", fontSize: 18 },
  link: { color: "#3DDC97", fontWeight: "600", marginTop: 4 },
  ok: { color: "#3DDC97" },
  error: { color: "#ff8f8f" },
});
