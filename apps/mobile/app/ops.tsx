import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { mobileApi, setOpsKey } from "@/lib/api";
import { t } from "@/lib/content";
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
    setMessage(
      key.trim() ? t("mobile.ops.keySet") : t("mobile.ops.keyCleared"),
    );
  }, [key]);

  async function loadMe() {
    setBusy(true);
    setError(null);
    try {
      const res = await mobileApi.opsMe();
      setRole(
        t("mobile.ops.role", {
          role: res.role ?? "none",
          via: res.via ?? "—",
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.ops.meFailed"));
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
        t("mobile.ops.counts", {
          users: res.counts.users,
          deposits: res.counts.creditedDeposits,
          fraud: res.counts.giftCardFraudQueue,
          orgs: res.counts.organizations,
        }),
      );
      const f = await mobileApi.opsFlags();
      setFlags(f.items);
      const q = await mobileApi.opsFraudQueue();
      setFraud(q.items);
      const s = await mobileApi.opsScreeningHits();
      setHits(s.items);
      setMessage(t("mobile.ops.dashboardLoaded"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.ops.dashboardFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function toggleFlag(flagKey: string, enabled: boolean) {
    setBusy(true);
    try {
      const res = await mobileApi.opsSetFlag({ key: flagKey, enabled: !enabled });
      setMessage(
        t("mobile.ops.flagOk", {
          key: res.key,
          state: res.enabled ? t("mobile.ops.on") : t("mobile.ops.off"),
        }),
      );
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.ops.flagFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function approve(orderId: string) {
    setBusy(true);
    try {
      const res = await mobileApi.giftCardApprove(orderId);
      setMessage(
        t("mobile.ops.approved", { id: res.order.id, status: res.order.status }),
      );
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.ops.approveFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function reject(orderId: string) {
    setBusy(true);
    try {
      const res = await mobileApi.giftCardReject(orderId);
      setMessage(
        t("mobile.ops.rejected", { id: res.order.id, status: res.order.status }),
      );
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.ops.rejectFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function clearHit(hitId: string) {
    setBusy(true);
    try {
      const res = await mobileApi.opsClearScreeningHit({
        hitId,
        note: t("mobile.ops.clearNote"),
      });
      setMessage(t("mobile.ops.cleared", { id: res.hit.id }));
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("mobile.ops.clearFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>{t("mobile.ops.title")}</Title>
      <Muted>{t("mobile.ops.lead")}</Muted>
      <Field
        secureTextEntry
        autoCapitalize="none"
        value={key}
        onChangeText={setKey}
        placeholder={t("mobile.ops.keyPh")}
      />
      <PrimaryButton label={t("mobile.ops.setKey")} onPress={unlock} />
      <GhostButton label={t("mobile.ops.whoAmI")} onPress={() => void loadMe()} />
      {role ? <Muted>{role}</Muted> : null}
      <PrimaryButton
        label={t("mobile.ops.loadDashboard")}
        busy={busy}
        onPress={() => void loadDashboard()}
      />
      {counts ? (
        <Panel>
          <OkText>{counts}</OkText>
        </Panel>
      ) : null}

      {flags.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Muted>{t("mobile.ops.flags")}</Muted>
          {flags.map((f) => (
            <Panel key={f.key}>
              <Text style={{ color: colors.text }}>
                {t("mobile.ops.flagRow", {
                  key: f.key,
                  state: f.enabled ? t("mobile.ops.on") : t("mobile.ops.off"),
                })}
                {f.defaultOff ? t("mobile.ops.defaultOff") : ""}
              </Text>
              <GhostButton
                label={f.enabled ? t("mobile.ops.disable") : t("mobile.ops.enable")}
                onPress={() => void toggleFlag(f.key, f.enabled)}
              />
            </Panel>
          ))}
        </View>
      ) : null}

      {fraud.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Muted>{t("mobile.ops.fraudQueue")}</Muted>
          {fraud.map((o) => (
            <Panel key={o.id}>
              <Text style={{ color: colors.text, fontWeight: "700" }}>
                {o.brand} · {o.countryCode}
              </Text>
              <Muted>
                {t("mobile.ops.fraudMeta", {
                  minor: o.settlementMinor,
                  asset: o.settlementAsset,
                  risk: o.riskScore ?? "—",
                })}
              </Muted>
              <PrimaryButton
                label={t("mobile.ops.approve")}
                busy={busy}
                onPress={() => void approve(o.id)}
              />
              <GhostButton
                label={t("mobile.ops.reject")}
                onPress={() => void reject(o.id)}
              />
            </Panel>
          ))}
        </View>
      ) : null}

      {hits.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Muted>{t("mobile.ops.screening")}</Muted>
          {hits.map((h) => (
            <Panel key={h.id}>
              <Text style={{ color: colors.text }}>
                {t("mobile.ops.hitRow", {
                  list: h.listName,
                  user: h.userId ?? "—",
                })}
              </Text>
              <Muted>{new Date(h.createdAt).toLocaleString()}</Muted>
              <GhostButton
                label={t("mobile.ops.clearHit")}
                onPress={() => void clearHit(h.id)}
              />
            </Panel>
          ))}
        </View>
      ) : null}

      <OkText>{message}</OkText>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
