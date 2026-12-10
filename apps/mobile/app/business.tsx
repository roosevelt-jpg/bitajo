import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { mobileApi } from "@/lib/api";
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
  const [keyName, setKeyName] = useState("Mobile key");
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
      setError(err instanceof Error ? err.message : "Load failed"),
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
      setMessage(`Org ${res.organization.name} created`);
      setName("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create org failed");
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
        companyName: companyName.trim() || selected?.organization.name || "Company",
        registrationNo: regNo.trim(),
      });
      setMessage(`KYB ${res.kyb.id} · ${res.kyb.status}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "KYB failed");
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
        name: keyName.trim() || "Mobile key",
      });
      setSecretNote(
        `Key ${res.apiKey.keyPrefix}… · secret shown once: ${res.secret}`,
      );
      setMessage("API key created — copy the secret now");
    } catch (err) {
      setError(err instanceof Error ? err.message : "API key failed");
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
      setSecretNote(`Webhook secret: ${res.secret}`);
      setMessage(`Webhook ${res.endpoint.id} → ${res.endpoint.url}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Webhook failed");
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
        `${res.organization.name} (${res.organization.countryCode}) · KYB ${res.kybStatus} · keys ${res.apiKeyCount} · hooks ${res.webhookCount} · corridors ${res.corridors.join(", ") || "—"}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Portal failed");
    } finally {
      setBusy(false);
    }
  }

  async function deliver() {
    if (!selectedId) return;
    setBusy(true);
    try {
      const res = await mobileApi.deliverWebhooks(selectedId);
      setMessage(`Delivered ${res.delivered.length} webhook(s)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deliver failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Business</Title>
      <Muted>Organizations, KYB, API keys, and webhooks.</Muted>

      <Field value={name} onChangeText={setName} placeholder="Organization name" />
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
        label="Create sandbox org"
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
            <Muted>{`${o.role} · ${o.organization.countryCode} · ${o.organization.sandbox ? "sandbox" : "live"} · KYB ${o.organization.kybStatus ?? "—"}`}</Muted>
          </Panel>
        </Pressable>
      ))}

      {selectedId ? (
        <>
          <Muted>KYB</Muted>
          <Field
            value={companyName}
            onChangeText={setCompanyName}
            placeholder="Legal company name"
          />
          <Field value={regNo} onChangeText={setRegNo} placeholder="Registration number" />
          <PrimaryButton
            label="Submit KYB"
            busy={busy}
            disabled={regNo.trim().length < 2}
            onPress={() => void submitKyb()}
          />

          <Muted>API key</Muted>
          <Field value={keyName} onChangeText={setKeyName} placeholder="Key name" />
          <PrimaryButton label="Create API key" busy={busy} onPress={() => void createKey()} />

          <Muted>Webhook</Muted>
          <Field
            autoCapitalize="none"
            value={webhookUrl}
            onChangeText={setWebhookUrl}
            placeholder="https://…"
          />
          <PrimaryButton
            label="Register webhook"
            busy={busy}
            onPress={() => void registerWebhook()}
          />
          <GhostButton label="Deliver pending webhooks" onPress={() => void deliver()} />
          <PrimaryButton label="Refresh portal" busy={busy} onPress={() => void loadPortal()} />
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
