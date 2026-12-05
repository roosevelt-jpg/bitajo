import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { mobileApi, setOpsKey } from "@/lib/api";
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

export default function OpsScreen() {
  const [key, setKey] = useState("");
  const [role, setRole] = useState<string | null>(null);
  const [counts, setCounts] = useState<string | null>(null);
  const [flags, setFlags] = useState<
    Array<{ key: string; enabled: boolean; defaultOff: boolean }>
  >([]);
  const [fraud, setFraud] = useState<
    Array<{
      id: string;
      brand: string;
      riskScore: number | null;
      countryCode: string;
      settlementAsset: string;
      settlementMinor: string;
    }>
  >([]);
  const [hits, setHits] = useState<
    Array<{ id: string; listName: string; userId: string | null; createdAt: string }>
  >([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const unlock = useCallback(() => {
    setOpsKey(key.trim());
    setMessage(key.trim() ? "Ops key set for this session" : "Ops key cleared");
  }, [key]);

  async function loadMe() {
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.opsMe();
      setRole(`${res.role ?? "none"} via ${res.via ?? "—"}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ops/me failed");
    } finally {
      setBusy(false);
    }
  }

  async function loadDashboard() {
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.opsDashboard();
      setCounts(
        `Users ${res.counts.users} · deposits ${res.counts.creditedDeposits} · fraud Q ${res.counts.giftCardFraudQueue} · orgs ${res.counts.organizations}`,
      );
      const f = await mobileApi.opsFlags();
      setFlags(f.items);
      const q = await mobileApi.opsFraudQueue();
      setFraud(q.items);
      const s = await mobileApi.opsScreeningHits();
      setHits(s.items);
      setMessage("Ops dashboard loaded");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dashboard failed");
    } finally {
      setBusy(false);
    }
  }

  async function toggleFlag(flagKey: string, enabled: boolean) {
    setBusy(true);
    try {
      const res = await mobileApi.opsSetFlag({ key: flagKey, enabled: !enabled });
      setMessage(`Flag ${res.key} → ${res.enabled ? "on" : "off"}`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Flag failed");
    } finally {
      setBusy(false);
    }
  }

  async function approve(orderId: string) {
    setBusy(true);
    try {
      const res = await mobileApi.giftCardApprove(orderId);
      setMessage(`Approved ${res.order.id} · ${res.order.status}`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approve failed");
    } finally {
      setBusy(false);
    }
  }

  async function reject(orderId: string) {
    setBusy(true);
    try {
      const res = await mobileApi.giftCardReject(orderId);
      setMessage(`Rejected ${res.order.id} · ${res.order.status}`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reject failed");
    } finally {
      setBusy(false);
    }
  }

  async function clearHit(hitId: string) {
    setBusy(true);
    try {
      const res = await mobileApi.opsClearScreeningHit({
        hitId,
        note: "cleared from mobile ops",
      });
      setMessage(`Cleared hit ${res.hit.id}`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Clear failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>Ops</Title>
      <Muted>Staff console — requires x-ops-key or staff RBAC.</Muted>
      <Field
        secureTextEntry
        autoCapitalize="none"
        value={key}
        onChangeText={setKey}
        placeholder="Ops API key"
      />
      <PrimaryButton label="Set ops key" onPress={unlock} />
      <GhostButton label="Who am I" onPress={() => void loadMe()} />
      {role ? <Muted>{role}</Muted> : null}
      <PrimaryButton label="Load dashboard" busy={busy} onPress={() => void loadDashboard()} />
      {counts ? (
        <Panel>
          <OkText>{counts}</OkText>
        </Panel>
      ) : null}

      {flags.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Muted>Feature flags</Muted>
          {flags.map((f) => (
            <Panel key={f.key}>
              <Text style={{ color: colors.text }}>
                {f.key} · {f.enabled ? "on" : "off"}
                {f.defaultOff ? " (default off)" : ""}
              </Text>
              <GhostButton
                label={f.enabled ? "Disable" : "Enable"}
                onPress={() => void toggleFlag(f.key, f.enabled)}
              />
            </Panel>
          ))}
        </View>
      ) : null}

      {fraud.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Muted>Gift-card fraud queue</Muted>
          {fraud.map((o) => (
            <Panel key={o.id}>
              <Text style={{ color: colors.text, fontWeight: "700" }}>
                {o.brand} · {o.countryCode}
              </Text>
              <Muted>{`${o.settlementMinor} ${o.settlementAsset} · risk ${o.riskScore ?? "—"}`}</Muted>
              <PrimaryButton
                label="Approve"
                busy={busy}
                onPress={() => void approve(o.id)}
              />
              <GhostButton label="Reject" onPress={() => void reject(o.id)} />
            </Panel>
          ))}
        </View>
      ) : null}

      {hits.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Muted>Screening hits</Muted>
          {hits.map((h) => (
            <Panel key={h.id}>
              <Text style={{ color: colors.text }}>
                {h.listName} · user {h.userId ?? "—"}
              </Text>
              <Muted>{new Date(h.createdAt).toLocaleString()}</Muted>
              <GhostButton label="Clear hit" onPress={() => void clearHit(h.id)} />
            </Panel>
          ))}
        </View>
      ) : null}

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
