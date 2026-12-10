import { useState } from "react";
import { Text, View } from "react-native";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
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

export default function CheckoutScreen() {
  const [orgId, setOrgId] = useState("");
  const [asset, setAsset] = useState("USDT");
  const [amount, setAmount] = useState("25");
  const [description, setDescription] = useState(t("mobile.checkout.defaultDesc"));
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [widgetUrl, setWidgetUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [payerId, setPayerId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.createCheckout({
        merchantUserId: userId,
        organizationId: orgId.trim() || undefined,
        assetCode: asset.trim().toUpperCase(),
        amountMinor: String(Math.round(Number(amount) * 100)),
        description: description.trim() || undefined,
        idempotencyKey: `m-co-${Date.now()}`,
      });
      setSessionId(res.session.id);
      setWidgetUrl(res.widgetUrl);
      setStatus(res.session.status);
      setMessage(t("mobile.checkout.session", { id: res.session.id }));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.checkout.createFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    if (!sessionId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.getCheckout(sessionId);
      setStatus(res.session.status);
      setMessage(
        t("mobile.checkout.sessionMeta", {
          amount: res.session.amountMinor,
          asset: res.session.assetCode,
          status: res.session.status,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.checkout.loadFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function pay() {
    const userId = getUserId();
    if (!userId || !sessionId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.payCheckout({
        sessionId,
        payerUserId: payerId.trim() || userId,
      });
      setStatus(res.session.status);
      setMessage(t("mobile.checkout.paid", { status: res.session.status }));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.checkout.payFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>{t("mobile.checkout.title")}</Title>
      <Muted>{t("mobile.checkout.lead")}</Muted>

      <Field
        autoCapitalize="none"
        value={orgId}
        onChangeText={setOrgId}
        placeholder={t("mobile.checkout.orgPh")}
      />
      <Field
        value={asset}
        onChangeText={setAsset}
        placeholder={t("mobile.checkout.assetPh")}
      />
      <Field
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
        placeholder={t("mobile.checkout.amountPh")}
      />
      <Field
        value={description}
        onChangeText={setDescription}
        placeholder={t("mobile.checkout.descPh")}
      />
      <PrimaryButton
        label={t("mobile.checkout.create")}
        busy={busy}
        onPress={() => void create()}
      />

      {sessionId ? (
        <Panel>
          <Text style={{ color: colors.brand, fontWeight: "700" }}>{sessionId}</Text>
          <Muted>
            {t("mobile.checkout.status", { status: status ?? "—" })}
          </Muted>
          {widgetUrl ? <Muted>{widgetUrl}</Muted> : null}
        </Panel>
      ) : null}

      <GhostButton
        label={t("mobile.checkout.refresh")}
        onPress={() => void refresh()}
      />

      <Muted>{t("mobile.checkout.payAs")}</Muted>
      <Field
        autoCapitalize="none"
        value={payerId}
        onChangeText={setPayerId}
        placeholder={t("mobile.checkout.payerPh")}
      />
      <PrimaryButton
        label={t("mobile.checkout.pay")}
        busy={busy}
        disabled={!sessionId}
        onPress={() => void pay()}
      />

      <View />
      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
