import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { mobileApi } from "@/lib/api";
import { authenticateSensitive } from "@/lib/biometrics";
import { getUserId } from "@/lib/session";
import { t } from "@/lib/content";
import { Icon } from "@/lib/Icon";
import { VirtualCard } from "@/lib/VirtualCard";
import { PinConfirmSheet } from "@/lib/pin";
import {
  allowScreenCapture,
  preventScreenCapture,
} from "@/lib/screen-capture";
import {
  ErrorText,
  Field,
  GhostButton,
  Muted,
  OkText,
  PrimaryButton,
  Screen,
  Tile,
  Title,
} from "@/lib/ui";
import { colors, fonts, radius } from "@/lib/theme";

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
  const [cardPin, setCardPin] = useState("");
  const [topUpAmount, setTopUpAmount] = useState("25");
  const [dailyLimit, setDailyLimit] = useState("500");
  const [monthlyLimit, setMonthlyLimit] = useState("5000");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [revealLeft, setRevealLeft] = useState(0);
  const [balanceLabel, setBalanceLabel] = useState<string | undefined>();

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    try {
      const [res, bals] = await Promise.all([
        mobileApi.listCards(userId),
        mobileApi.balances(userId).catch(() => null),
      ]);
      setCards(res.items);
      if (!selected && res.items[0]) setSelected(res.items[0].id);
      if (bals?.balances?.length) {
        const primary =
          bals.balances.find((b) => b.isHomeFiat) ??
          bals.balances.find((b) => b.assetCode === "USD" || b.assetCode === "USDT") ??
          bals.balances[0];
        if (primary) {
          setBalanceLabel(
            `${primary.available.toLocaleString(undefined, {
              maximumFractionDigits: 2,
            })} ${primary.assetCode}`,
          );
        }
        void mobileApi.ensureCryptoAddresses(userId).catch(() => undefined);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load cards");
    }
  }, [selected]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!revealed) return;
    setRevealLeft(30);
    void preventScreenCapture();
    const tick = setInterval(() => {
      setRevealLeft((s) => {
        if (s <= 1) {
          clearInterval(tick);
          setRevealed(false);
          void allowScreenCapture();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      clearInterval(tick);
      void allowScreenCapture();
    };
  }, [revealed]);

  const active = cards.find((c) => c.id === selected) ?? cards[0];

  async function revealDetails() {
    setError(null);
    const ok = await authenticateSensitive(t("mobile.cards.revealPrompt"));
    if (!ok) {
      setError(t("mobile.cards.faceRequired"));
      return;
    }
    setRevealed(true);
    setMessage(t("mobile.cards.revealed"));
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

  async function topUp(walletPin: string) {
    const userId = getUserId();
    if (!userId || !active) return;
    setBusy(true);
    setPinOpen(false);
    try {
      const amountMinor = String(Math.round(Number(topUpAmount) * 100));
      const res = await mobileApi.topUpCard({
        userId,
        cardId: active.id,
        amountMinor,
        pin: walletPin,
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
        merchantName: "Sawa",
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
    <View style={{ flex: 1 }}>
      <Screen>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Title>{t("mobile.cards.title")}</Title>
          <Pressable
            onPress={() => router.push("/card-create")}
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.line,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="plus" color={colors.ink} />
          </Pressable>
        </View>
        <Muted>{t("mobile.cards.lead")}</Muted>

        {cards.length ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingVertical: 8 }}
          >
            {cards.map((c, i) => {
              const themes = ["cobalt", "metal", "lime", "aurora", "pearl"] as const;
              const on = active?.id === c.id;
              return (
                <Pressable key={c.id} onPress={() => setSelected(c.id)} style={{ width: 300 }}>
                  <VirtualCard
                    last4={c.last4}
                    theme={themes[i % themes.length]}
                    balanceLabel={balanceLabel}
                    status={
                      on && revealed && revealLeft > 0
                        ? `Visible ${revealLeft}s`
                        : c.status
                    }
                    frozen={c.status === "FROZEN"}
                    pan={
                      on && revealed
                        ? `4111 4812 9033 ${c.last4}`
                        : undefined
                    }
                    cvv={on && revealed ? "318" : undefined}
                    network={i % 2 === 0 ? "visa" : "mastercard"}
                  />
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => router.push("/card-create")}
              style={{
                width: 220,
                minHeight: 188,
                borderRadius: 16,
                borderWidth: 2,
                borderStyle: "dashed",
                borderColor: colors.line,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.surface,
              }}
            >
              <Icon name="plus" color={colors.muted} />
              <Text style={{ color: colors.muted, fontFamily: fonts.textSemi, fontWeight: "600" }}>New card</Text>
            </Pressable>
          </ScrollView>
        ) : (
          <Muted>{t("mobile.cards.empty")}</Muted>
        )}

        {cards.length > 1 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {cards.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setSelected(c.id)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: radius.pill,
                  backgroundColor:
                    selected === c.id ? colors.brandSoft : colors.surface,
                }}
              >
                <Text
                  style={{
                    color: selected === c.id ? colors.brand : colors.ink,
                    fontWeight: "600",
                    fontFamily: fonts.textSemi,
                  }}
                >
                  {t("mobile.cards.last4", { last4: c.last4 })}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {active ? (
          <>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 12,
                justifyContent: "space-between",
              }}
            >
              <Tile
                icon="plus"
                label={t("mobile.cards.fund")}
                onPress={() =>
                  router.push({ pathname: "/card-fund", params: { id: active.id } })
                }
              />
              <Tile
                icon="lock"
                label={
                  active.status === "FROZEN"
                    ? t("mobile.cards.unfreeze")
                    : t("mobile.cards.freeze")
                }
                onPress={() => void freeze()}
              />
              <Tile
                icon="eye"
                label={revealed ? `${revealLeft}s` : t("mobile.cards.details")}
                onPress={() => void revealDetails()}
              />
              <Tile
                icon="gear"
                label={t("mobile.cards.settings")}
                onPress={() =>
                  router.push({ pathname: "/card-settings", params: { id: active.id } })
                }
              />
            </View>

            <Field
              keyboardType="decimal-pad"
              value={topUpAmount}
              onChangeText={setTopUpAmount}
              placeholder={t("mobile.cards.topupPh")}
            />
            <PrimaryButton
              label={t("mobile.cards.fundCta", { amount: topUpAmount })}
              busy={busy}
              onPress={() => setPinOpen(true)}
            />

            <Muted>{t("mobile.cards.controls")}</Muted>
            <Field
              keyboardType="decimal-pad"
              value={dailyLimit}
              onChangeText={setDailyLimit}
              placeholder={t("mobile.cards.dailyPh")}
            />
            <Field
              keyboardType="decimal-pad"
              value={monthlyLimit}
              onChangeText={setMonthlyLimit}
              placeholder={t("mobile.cards.monthlyPh")}
            />
            <PrimaryButton
              label={t("mobile.cards.saveLimits")}
              busy={busy}
              onPress={() => void saveControls()}
            />
            <View style={{ flexDirection: "row", gap: 12, justifyContent: "center" }}>
              <GhostButton
                label={
                  active.onlineEnabled !== false
                    ? t("mobile.cards.disableOnline")
                    : t("mobile.cards.enableOnline")
                }
                onPress={() => void toggleChannel("online")}
              />
              <GhostButton
                label={
                  active.atmEnabled !== false
                    ? t("mobile.cards.disableAtm")
                    : t("mobile.cards.enableAtm")
                }
                onPress={() => void toggleChannel("atm")}
              />
            </View>

            <Muted>{t("mobile.cards.pinLabel")}</Muted>
            <Field
              keyboardType="number-pad"
              secureTextEntry
              maxLength={12}
              value={cardPin}
              onChangeText={setCardPin}
              placeholder={t("mobile.cards.pinPh")}
            />
            <PrimaryButton
              label={t("mobile.cards.setPin")}
              busy={busy}
              disabled={cardPin.length < 4}
              onPress={() => void setPinBlock()}
            />

            <Muted>{t("mobile.cards.tds")}</Muted>
            <PrimaryButton
              label={t("mobile.cards.create3ds")}
              busy={busy}
              onPress={() => void start3ds()}
            />
            {challengeId ? (
              <View style={{ gap: 8 }}>
                <Muted>{t("mobile.cards.challenge", { id: challengeId })}</Muted>
                <PrimaryButton
                  label={t("mobile.cards.approve3ds")}
                  busy={busy}
                  onPress={() => void resolve3ds(true)}
                />
                <GhostButton
                  label={t("mobile.cards.reject3ds")}
                  onPress={() => void resolve3ds(false)}
                />
              </View>
            ) : null}
          </>
        ) : (
          <PrimaryButton
            label={t("mobile.cards.create")}
            busy={busy}
            onPress={() => router.push("/card-create")}
          />
        )}

        <OkText>{message}</OkText>
        <ErrorText>{error}</ErrorText>
      </Screen>
      <PinConfirmSheet
        visible={pinOpen}
        title={t("mobile.pin.confirmTitle")}
        subtitle={`Fund card · $${topUpAmount}`}
        onCancel={() => setPinOpen(false)}
        onConfirm={(walletPin) => void topUp(walletPin)}
      />
    </View>
  );
}
