import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { mobileApi } from "@/lib/api";
import { getUserId } from "@/lib/session";
import {
  ErrorText,
  Field,
  GhostButton,
  Muted,
  OkText,
  Panel,
  PrimaryButton,
  Screen,
  Title,
} from "@/lib/ui";
import { colors } from "@/lib/theme";

type Card = {
  id: string;
  last4: string;
  status: string;
  dailyLimitMinor?: string;
  monthlyLimitMinor?: string;
  pinSet?: boolean;
  onlineEnabled?: boolean;
  atmEnabled?: boolean;
};

export default function CardsScreen() {
  const [cards, setCards] = useState<Card[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [cardPin, setCardPin] = useState("");
  const [topUpAmount, setTopUpAmount] = useState("25");
  const [dailyLimit, setDailyLimit] = useState("500");
  const [monthlyLimit, setMonthlyLimit] = useState("5000");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    try {
      const res = await mobileApi.listCards(userId);
      setCards(res.items);
      if (!selected && res.items[0]) setSelected(res.items[0].id);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load cards");
    }
  }, [selected]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const active = cards.find((c) => c.id === selected) ?? cards[0];

  async function issue() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    try {
      const res = await mobileApi.issueCard(userId);
      setMessage(`Issued ····${res.card.last4}`);
      setSelected(res.card.id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Issue failed");
    } finally {
      setBusy(false);
    }
  }

  async function freeze() {
    const userId = getUserId();
    if (!userId || !active) return;
    setBusy(true);
    try {
      const res = await mobileApi.freezeCard(
        userId,
        active.id,
        active.status !== "FROZEN",
      );
      setMessage(`····${res.card.last4} → ${res.card.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Freeze failed");
    } finally {
      setBusy(false);
    }
  }

  async function topUp() {
    const userId = getUserId();
    if (!userId || !active) return;
    setBusy(true);
    try {
      const amountMinor = String(Math.round(Number(topUpAmount) * 100));
      const res = await mobileApi.topUpCard({
        userId,
        cardId: active.id,
        amountMinor,
        pin,
        idempotencyKey: `m-tu-${Date.now()}`,
      });
      setMessage(
        `Top-up ${res.topUp.amountMinor}${
          res.topUp.cardBalanceMinor ? ` · bal ${res.topUp.cardBalanceMinor}` : ""
        }`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Top-up failed");
    } finally {
      setBusy(false);
    }
  }

  async function saveControls() {
    const userId = getUserId();
    if (!userId || !active) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.setCardControls({
        userId,
        cardId: active.id,
        dailyLimitMinor: String(Math.round(Number(dailyLimit) * 100)),
        monthlyLimitMinor: String(Math.round(Number(monthlyLimit) * 100)),
        onlineEnabled: active.onlineEnabled !== false,
        atmEnabled: active.atmEnabled !== false,
      });
      setMessage(
        `Limits daily ${res.card.dailyLimitMinor} / monthly ${res.card.monthlyLimitMinor}`,
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Controls failed");
    } finally {
      setBusy(false);
    }
  }

  async function toggleChannel(kind: "online" | "atm") {
    const userId = getUserId();
    if (!userId || !active) return;
    setBusy(true);
    try {
      await mobileApi.setCardControls({
        userId,
        cardId: active.id,
        onlineEnabled:
          kind === "online" ? !(active.onlineEnabled !== false) : active.onlineEnabled,
        atmEnabled:
          kind === "atm" ? !(active.atmEnabled !== false) : active.atmEnabled,
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Toggle failed");
    } finally {
      setBusy(false);
    }
  }

  async function setPinBlock() {
    const userId = getUserId();
    if (!userId || !active) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.setCardPin({
        userId,
        cardId: active.id,
        pinBlock: cardPin,
      });
      setMessage(`PIN ${res.card.pinSet ? "set" : "updated"}`);
      setCardPin("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "PIN failed");
    } finally {
      setBusy(false);
    }
  }

  async function start3ds() {
    const userId = getUserId();
    if (!userId || !active) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.create3ds({
        userId,
        cardId: active.id,
        amountMinor: String(Math.round(Number(topUpAmount) * 100)),
        merchantName: "Bitajo demo merchant",
      });
      setChallengeId(res.challengeId);
      setMessage(`3DS ${res.status}${res.acsUrl ? ` · ACS ready` : ""}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "3DS create failed");
    } finally {
      setBusy(false);
    }
  }

  async function resolve3ds(approve: boolean) {
    const userId = getUserId();
    if (!userId || !challengeId) return;
    setBusy(true);
    try {
      const res = await mobileApi.resolve3ds({
        userId,
        challengeId,
        approve,
      });
      setMessage(`3DS → ${res.status}`);
      setChallengeId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "3DS resolve failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Cards</Title>
      <Muted>Issue, freeze, limits, PIN, top-up, and 3DS (Lithic when live).</Muted>
      <PrimaryButton label="Issue card" busy={busy} onPress={() => void issue()} />

      {cards.map((c) => (
        <Pressable key={c.id} onPress={() => setSelected(c.id)}>
          <Panel>
            <Text
              style={{
                color: selected === c.id ? colors.mint : colors.text,
                fontWeight: "700",
              }}
            >
              ···· {c.last4} · {c.status}
              {c.pinSet ? " · PIN set" : ""}
            </Text>
            <Muted>{`Daily ${c.dailyLimitMinor ?? "—"} · Monthly ${c.monthlyLimitMinor ?? "—"}`}</Muted>
            <Muted>{`Online ${c.onlineEnabled !== false ? "on" : "off"} · ATM ${c.atmEnabled !== false ? "on" : "off"}`}</Muted>
          </Panel>
        </Pressable>
      ))}
      {cards.length === 0 ? <Muted>No cards yet</Muted> : null}

      {active ? (
        <>
          <PrimaryButton
            label={active.status === "FROZEN" ? "Unfreeze" : "Freeze"}
            busy={busy}
            onPress={() => void freeze()}
          />
          <Field
            keyboardType="decimal-pad"
            value={topUpAmount}
            onChangeText={setTopUpAmount}
            placeholder="Top-up / 3DS USD"
          />
          <Field
            keyboardType="number-pad"
            secureTextEntry
            maxLength={6}
            value={pin}
            onChangeText={setPin}
            placeholder="Wallet PIN for top-up"
          />
          <PrimaryButton
            label="Top up"
            busy={busy}
            disabled={pin.length !== 6}
            onPress={() => void topUp()}
          />

          <Muted>Spending controls</Muted>
          <Field
            keyboardType="decimal-pad"
            value={dailyLimit}
            onChangeText={setDailyLimit}
            placeholder="Daily limit USD"
          />
          <Field
            keyboardType="decimal-pad"
            value={monthlyLimit}
            onChangeText={setMonthlyLimit}
            placeholder="Monthly limit USD"
          />
          <PrimaryButton label="Save limits" busy={busy} onPress={() => void saveControls()} />
          <View style={{ flexDirection: "row", gap: 12, justifyContent: "center" }}>
            <GhostButton
              label={active.onlineEnabled !== false ? "Disable online" : "Enable online"}
              onPress={() => void toggleChannel("online")}
            />
            <GhostButton
              label={active.atmEnabled !== false ? "Disable ATM" : "Enable ATM"}
              onPress={() => void toggleChannel("atm")}
            />
          </View>

          <Muted>Card PIN (4–12 digits)</Muted>
          <Field
            keyboardType="number-pad"
            secureTextEntry
            maxLength={12}
            value={cardPin}
            onChangeText={setCardPin}
            placeholder="Card PIN block"
          />
          <PrimaryButton
            label="Set card PIN"
            busy={busy}
            disabled={cardPin.length < 4}
            onPress={() => void setPinBlock()}
          />

          <Muted>3-D Secure challenge</Muted>
          <PrimaryButton label="Create 3DS challenge" busy={busy} onPress={() => void start3ds()} />
          {challengeId ? (
            <View style={{ gap: 8 }}>
              <Muted>{`Challenge ${challengeId}`}</Muted>
              <PrimaryButton label="Approve 3DS" busy={busy} onPress={() => void resolve3ds(true)} />
              <GhostButton label="Reject 3DS" onPress={() => void resolve3ds(false)} />
            </View>
          ) : null}
        </>
      ) : null}

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
