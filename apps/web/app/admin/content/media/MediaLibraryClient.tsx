"use client";

import { useCallback, useEffect, useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { StatusMessage } from "@/components/ui";
import { cmsFetch } from "@/lib/cms/cms-fetch";

type Asset = {
  key: string;
  url: string;
  defaultUrl: string;
  mime: string;
  alt: string;
  folder: string;
  tags: string[];
  isSeeded: boolean;
  usage: string[];
  versions: Array<{ id: string; url: string; createdAt: string }>;
  sizeBytes: number;
  updatedAt: string;
};

export function MediaLibraryClient() {
  const { can } = useCmsMe();
  const canManage = can("manage_media");
  const [items, setItems] = useState<Asset[]>([]);
  const [q, setQ] = useState("");
  const [folder, setFolder] = useState("");
  const [seeded, setSeeded] = useState<"all" | "seeded" | "uploaded">("all");
  const [selected, setSelected] = useState<Asset | null>(null);
  const [alt, setAlt] = useState("");
  const [tags, setTags] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (folder) params.set("folder", folder);
      if (seeded !== "all") params.set("seeded", seeded);
      const res = await cmsFetch(`/api/cms/media?${params}`);
      const data = (await res.json()) as { items?: Asset[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setItems(data.items ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }, [q, folder, seeded]);

  useEffect(() => {
    void load();
  }, [load]);

  function open(asset: Asset) {
    setSelected(asset);
    setAlt(asset.alt);
    setTags(asset.tags.join(", "));
    setToast(null);
  }

  async function saveMeta() {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await cmsFetch("/api/cms/media", {
        method: "PUT",
        body: JSON.stringify({
          key: selected.key,
          alt,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      const data = (await res.json()) as { asset?: Asset; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setSelected(data.asset!);
      setToast("Alt/tags saved");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function replace(file: File) {
    if (!selected) return;
    setBusy(true);
    setToast(null);
    try {
      const form = new FormData();
      form.set("key", selected.key);
      form.set("alt", alt);
      form.set("file", file);
      const res = await cmsFetch("/api/cms/media", { method: "POST", body: form });
      const data = (await res.json()) as { asset?: Asset; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      setSelected(data.asset!);
      setToast("Replaced — previous URL kept in versions");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function resetDefault() {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await cmsFetch(`/api/cms/media/${encodeURIComponent(selected.key)}`, {
        method: "POST",
        body: JSON.stringify({ action: "reset" }),
      });
      const data = (await res.json()) as { asset?: Asset; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Reset failed");
      setSelected(data.asset!);
      setToast("Reset to default");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setBusy(false);
    }
  }

  async function restoreVersion(versionId: string) {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await cmsFetch(`/api/cms/media/${encodeURIComponent(selected.key)}`, {
        method: "POST",
        body: JSON.stringify({ action: "restore", versionId }),
      });
      const data = (await res.json()) as { asset?: Asset; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Restore failed");
      setSelected(data.asset!);
      setToast("Version restored");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Restore failed");
    } finally {
      setBusy(false);
    }
  }

  const folders = [...new Set(items.map((i) => i.folder))];

  return (
    <>
      <div className="row" style={{ flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search key, alt, tags"
          style={{ maxWidth: 280 }}
        />
        <select value={folder} onChange={(e) => setFolder(e.target.value)} style={{ width: "auto" }}>
          <option value="">All folders</option>
          {folders.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        <select
          value={seeded}
          onChange={(e) => setSeeded(e.target.value as typeof seeded)}
          style={{ width: "auto" }}
        >
          <option value="all">All</option>
          <option value="seeded">Seeded</option>
          <option value="uploaded">Replaced / uploaded</option>
        </select>
      </div>

      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      {loading ? <p className="muted">Loading media…</p> : null}

      <div className="panel2">
        <div className="grid3">
          {items.map((a) => (
            <button
              key={a.key}
              type="button"
              className="card soft stackv"
              style={{
                gap: 8,
                textAlign: "left",
                cursor: "pointer",
                border: selected?.key === a.key ? "2px solid var(--brand)" : undefined,
              }}
              onClick={() => open(a)}
            >
              <div
                style={{
                  aspectRatio: "16/10",
                  borderRadius: 12,
                  background: `center/cover url(${a.url}), var(--brand-soft)`,
                }}
              />
              <code style={{ fontSize: 12 }}>{a.key}</code>
              <span className="small muted">{a.alt}</span>
              <span className="pill">{a.isSeeded ? "Seeded" : "Uploaded"}</span>
            </button>
          ))}
        </div>

        {selected ? (
          <div className="card stackv">
            <div className="row between">
              <h3>{selected.key}</h3>
              <span className="pill">{selected.folder}</span>
            </div>
            <div
              style={{
                aspectRatio: "16/10",
                borderRadius: 12,
                background: `center/contain no-repeat url(${selected.url}), #0b0d17`,
              }}
            />
            <p className="small muted">
              {selected.mime} · {(selected.sizeBytes / 1024).toFixed(1)} KB ·{" "}
              {selected.isSeeded ? "seeded (cannot delete)" : "upload"}
            </p>
            <label className="f">
              Alt text
              <input value={alt} onChange={(e) => setAlt(e.target.value)} />
            </label>
            <label className="f">
              Tags
              <input value={tags} onChange={(e) => setTags(e.target.value)} />
            </label>
            <div className="small">
              <b>Used on</b>
              <div className="muted">{selected.usage.join(" · ") || "—"}</div>
            </div>
            <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy || !canManage}
                onClick={() => void saveMeta()}
              >
                Save meta
              </button>
              <label
                className="btn btn-primary btn-sm"
                style={{ cursor: canManage ? "pointer" : "not-allowed", opacity: canManage ? 1 : 0.5 }}
              >
                Replace
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  style={{ display: "none" }}
                  disabled={busy || !canManage}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void replace(f);
                    e.target.value = "";
                  }}
                />
              </label>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy || !canManage || selected.url === selected.defaultUrl}
                onClick={() => void resetDefault()}
              >
                Reset to default
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void navigator.clipboard.writeText(selected.url)}
              >
                Copy URL
              </button>
            </div>
            {selected.versions.length > 0 ? (
              <>
                <h4 style={{ marginTop: 8 }}>Versions</h4>
                <div className="list">
                  {selected.versions.map((v) => (
                    <div key={v.id} className="li">
                      <div className="grow">
                        <div className="t">{v.id}</div>
                        <div className="s">{new Date(v.createdAt).toLocaleString()}</div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        disabled={busy || !canManage}
                        onClick={() => void restoreVersion(v.id)}
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="small muted">No prior versions yet.</p>
            )}
            <p className="note">Seeded images can be replaced or reset, never deleted.</p>
          </div>
        ) : (
          <div className="card">
            <p className="muted">Select an asset to edit alt text, replace, or restore versions.</p>
          </div>
        )}
      </div>
    </>
  );
}
