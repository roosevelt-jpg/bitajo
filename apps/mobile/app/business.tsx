import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { mobileApi } from "@/lib/api";
import { t } from "@/lib/content";
import { getUserId } from "@/lib/session";
import { loadCountry, type LaunchCountry } from "@/lib/country";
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

type OrgRow = {
  role: string;
  organization: {
    id: string;
    name: string;
    countryCode: string;
    sandbox: boolean;
    kybStatus?: string;
  };
};

export default function BusinessScreen() {
  const [orgs, setOrgs] = useState<OrgRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [regNo, setRegNo] = useState("");
  const [keyName, setKeyName] = useState(t("mobile.business.defaultKeyName"));
  const [webhookUrl, setWebhookUrl] = useState("https://example.com/hooks/bitajo");
  const [portal, setPortal] = useState<string | null>(null);
  const [secretNote, setSecretNote] = useState<string | null>(null);
  const [country, setCountry] = useState<LaunchCountry>("NG");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    const res = await mobileApi.listOrgs(userId);
    setOrgs(res.items);
    if (!selectedId && res.items[0]) setSelectedId(res.items[0].organization.id);
  }, [selectedId]);

  useEffect(() => {
    void loadCountry().then(setCountry);
    void refresh().catch((err) =>
      setError(err instanceof Error ? err.message : t("mobile.business.loadFailed")),
    );
  }, [refresh]);

  const selected = orgs.find((o) => o.organization.id === selectedId);

  async function createOrg() {
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.createOrg({
        userId,
        name: name.trim(),
        countryCode: country,
        sandbox: true,
      });
      setSelectedId(res.organization.id);
      setMessage(t("mobile.business.orgCreated", { name: res.organization.name }));
      setName("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.business.createFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function submitKyb() {
    const userId = getUserId();
    if (!userId || !selectedId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.submitKyb({
        userId,
        organizationId: selectedId,
        companyName:
          companyName.trim() ||
          selected?.organization.name ||
          t("mobile.business.defaultCompany"),
        registrationNo: regNo.trim(),
      });
      setMessage(
        t("mobile.business.kybOk", { id: res.kyb.id, status: res.kyb.status }),
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.business.kybFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function createKey() {
    const userId = getUserId();
    if (!userId || !selectedId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.createApiKey({
        userId,
        organizationId: selectedId,
        name: keyName.trim() || t("mobile.business.defaultKeyName"),
      });
      setSecretNote(
        t("mobile.business.keySecret", {
          prefix: res.apiKey.keyPrefix,
          secret: res.secret,
        }),
      );
      setMessage(t("mobile.business.keyCreated"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.business.keyFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function registerWebhook() {
    const userId = getUserId();
    if (!userId || !selectedId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.registerWebhook({
        userId,
        organizationId: selectedId,
        url: webhookUrl.trim(),
        events: ["checkout.paid", "payout.completed", "deposit.credited"],
      });
      setSecretNote(t("mobile.business.webhookSecret", { secret: res.secret }));
      setMessage(
        t("mobile.business.webhookOk", {
          id: res.endpoint.id,
          url: res.endpoint.url,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.business.webhookFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function loadPortal() {
    const userId = getUserId();
    if (!userId || !selectedId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.businessPortal(userId, selectedId);
      setPortal(
        t("mobile.business.portal", {
          name: res.organization.name,
          country: res.organization.countryCode,
          kyb: res.kybStatus,
          keys: res.apiKeyCount,
          hooks: res.webhookCount,
          corridors: res.corridors.join(", ") || "—",
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.business.portalFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function deliver() {
    if (!selectedId) return;
    setBusy(true);
    try {
      const res = await mobileApi.deliverWebhooks(selectedId);
      setMessage(
        t("mobile.business.delivered", { count: res.delivered.length }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.business.deliverFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>{t("mobile.business.title")}</Title>
      <Muted>{t("mobile.business.lead")}</Muted>

      <Field
        value={name}
        onChangeText={setName}
        placeholder={t("mobile.business.orgNamePh")}
      />
      <View style={{ flexDirection: "row", gap: 16 }}>
        {(["NG", "GH"] as LaunchCountry[]).map((c) => (
          <Pressable key={c} onPress={() => setCountry(c)}>
            <Text style={{ color: country === c ? colors.brand : colors.muted, fontWeight: "700" }}>
              {c}
            </Text>
          </Pressable>
        ))}
      </View>
      <PrimaryButton
        label={t("mobile.business.createOrg")}
        busy={busy}
        disabled={!name.trim()}
        onPress={() => void createOrg()}
      />

      {orgs.map((o) => (
        <Pressable key={o.organization.id} onPress={() => setSelectedId(o.organization.id)}>
          <Panel>
            <Text
              style={{
                color: selectedId === o.organization.id ? colors.brand : colors.ink,
                fontWeight: "700",
              }}
            >
              {o.organization.name}
            </Text>
            <Muted>
              {t("mobile.business.orgMeta", {
                role: o.role,
                country: o.organization.countryCode,
                mode: o.organization.sandbox
                  ? t("mobile.business.sandbox")
                  : t("mobile.business.live"),
                kyb: o.organization.kybStatus ?? "—",
              })}
            </Muted>
          </Panel>
        </Pressable>
      ))}

      {selectedId ? (
        <>
          <Muted>{t("mobile.business.kyb")}</Muted>
          <Field
            value={companyName}
            onChangeText={setCompanyName}
            placeholder={t("mobile.business.companyPh")}
          />
          <Field
            value={regNo}
            onChangeText={setRegNo}
            placeholder={t("mobile.business.regPh")}
          />
          <PrimaryButton
            label={t("mobile.business.submitKyb")}
            busy={busy}
            disabled={regNo.trim().length < 2}
            onPress={() => void submitKyb()}
          />

          <Muted>{t("mobile.business.apiKey")}</Muted>
          <Field
            value={keyName}
            onChangeText={setKeyName}
            placeholder={t("mobile.business.keyNamePh")}
          />
          <PrimaryButton
            label={t("mobile.business.createKey")}
            busy={busy}
            onPress={() => void createKey()}
          />

          <Muted>{t("mobile.business.webhook")}</Muted>
          <Field
            autoCapitalize="none"
            value={webhookUrl}
            onChangeText={setWebhookUrl}
            placeholder={t("mobile.business.webhookPh")}
          />
          <PrimaryButton
            label={t("mobile.business.registerWebhook")}
            busy={busy}
            onPress={() => void registerWebhook()}
          />
          <GhostButton
            label={t("mobile.business.deliver")}
            onPress={() => void deliver()}
          />
          <PrimaryButton
            label={t("mobile.business.refreshPortal")}
            busy={busy}
            onPress={() => void loadPortal()}
          />
          {portal ? (
            <Panel>
              <OkText>{portal}</OkText>
            </Panel>
          ) : null}
          {secretNote ? (
            <Panel>
              <Text style={{ color: colors.brand }}>{secretNote}</Text>
            </Panel>
          ) : null}
        </>
      ) : null}

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
