import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Field,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";

export default function CardsScreen() {
  const [cards, setCards] = useState<
    Array<{ id: string; last4: string; status: string }>
  >([]);
  const [pin, setPin] = useState("");
  const [topUpAmount, setTopUpAmount] = useState("25");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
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
    try {
      const res = await mobileApi.issueCard(userId);
      setMessage(`Issued ····${res.card.last4}`);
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
      const res = await mobileApi.freezeCard(userId, cardId, status !== "FROZEN");
      setMessage(`····${res.card.last4} → ${res.card.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Freeze failed");
    } finally {
      setBusy(false);
    }
  }

  async function topUp(cardId: string) {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    try {
      const amountMinor = String(Math.round(Number(topUpAmount) * 100));
      const res = await mobileApi.topUpCard({
        userId,
        cardId,
        amountMinor,
        pin,
        idempotencyKey: `m-tu-${Date.now()}`,
      });
      setMessage(`Top-up ${res.topUp.amountMinor}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Top-up failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Cards</Title>
      <Muted>Virtual USD cards — Lithic when live, mock by default.</Muted>
      <PrimaryButton label="Issue card" busy={busy} onPress={() => void issue()} />
      <Field keyboardType="decimal-pad" value={topUpAmount} onChangeText={setTopUpAmount} placeholder="Top-up USD" />
      <Field keyboardType="number-pad" secureTextEntry maxLength={6} value={pin} onChangeText={setPin} placeholder="PIN for top-up" />
      {cards.map((c) => (
        <Panel key={c.id}>
          <Muted>{`···· ${c.last4} · ${c.status}`}</Muted>
          <View style={{ gap: 8 }}>
            <PrimaryButton
              label={c.status === "FROZEN" ? "Unfreeze" : "Freeze"}
              busy={busy}
              onPress={() => void freeze(c.id, c.status)}
            />
            <PrimaryButton
              label="Top up"
              busy={busy}
              disabled={pin.length !== 6}
              onPress={() => void topUp(c.id)}
            />
          </View>
        </Panel>
      ))}
      {cards.length === 0 ? <Muted>No cards yet</Muted> : null}
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
