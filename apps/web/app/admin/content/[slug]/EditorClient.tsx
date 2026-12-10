"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { cmsFetch } from "@/lib/cms/cms-fetch";
import type { CmsPage } from "@/lib/cms/types";

type Status = CmsPage["status"];

type Revision = {
  id: string;
  note: string;
  createdAt: string;
  createdById: string;
};

export function EditorClient({
  page: initial,
  liveHref,
  initialRevisions = [],
}: {
  page: CmsPage;
  liveHref: string;
  initialRevisions?: Revision[];
}) {
  const { me, can } = useCmsMe();
  const canEdit = can("edit_draft");
  const canPublish = can("publish");

  const [page, setPage] = useState(initial);
  const [status, setStatus] = useState<Status>(initial.status);
  const [scheduleAt, setScheduleAt] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [revisions, setRevisions] = useState<Revision[]>(initialRevisions);
  const [sections, setSections] = useState(
    initial.sections.map((s) => ({ ...s })),
  );

  const visibleCount = useMemo(() => sections.filter((s) => s.visible).length, [sections]);
  const draftPreviewHref = `/preview/${page.slug}`;

  async function persist(action: "save" | "publish" | "schedule" | "draft" | "restore", extra?: {
    revisionId?: string;
    note?: string;
  }) {
    setPending(true);
    setMessage(null);
    try {
      const nextPage: CmsPage = {
        ...page,
        status:
          action === "publish"
            ? "PUBLISHED"
            : action === "draft"
              ? "DRAFT"
              : action === "schedule"
                ? "SCHEDULED"
                : page.status,
        sections: sections.map((s, order) => ({ ...s, order })),
      };
      const res = await cmsFetch(`/api/cms/pages/${page.slug}`, {
        method: "PUT",
        body: JSON.stringify({
          action,
          page: nextPage,
          publishAt: scheduleAt || undefined,
          revisionId: extra?.revisionId,
          note: extra?.note,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        page?: CmsPage;
        revisions?: Revision[];
        storage?: string;
        role?: string;
        label?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      if (data.page) {
        setPage(data.page);
        setStatus(data.page.status);
        setSections(data.page.sections.slice().sort((a, b) => a.order - b.order));
      }
      if (data.revisions) setRevisions(data.revisions);
      setMessage(
        `${action} ok · storage ${data.storage ?? "file"} · ${data.page?.status ?? status}`,
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Save failed");
    } finally {
      setPending(false);
    }
  }

  function move(key: string, dir: -1 | 1) {
    setSections((list) => {
      const idx = list.findIndex((s) => s.key === key);
      if (idx < 0) return list;
      const j = idx + dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      const tmp = next[idx]!;
      next[idx] = next[j]!;
      next[j] = tmp;
      return next.map((s, order) => ({ ...s, order }));
    });
  }

  return (
    <div className="body">
      <div className="pagettl">
        <div>
          <h1>{page.title}</h1>
          <p>
            {visibleCount} visible sections · status{" "}
            <span
              className={`pill${status === "PUBLISHED" ? " up" : status === "SCHEDULED" ? " brand" : ""}`}
            >
              {status}
            </span>
            {me ? (
              <>
                {" "}
                · <span className="muted small">{me.label}</span>
              </>
            ) : null}
          </p>
        </div>
        <div className="row">
          <Link className="btn btn-ghost" href={draftPreviewHref} target="_blank">
            Draft preview
          </Link>
          <Link className="btn btn-ghost" href={liveHref} target="_blank">
            Live
          </Link>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={pending || !canEdit}
            onClick={() => void persist("draft")}
          >
            Save draft
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending || !canPublish}
            title={canPublish ? undefined : "Publisher (ADMIN) only"}
            onClick={() => void persist("publish")}
          >
            Publish now
          </button>
        </div>
      </div>

      {message ? (
        <div className="banner brand">
          <span style={{ flex: 1 }}>{message}</span>
        </div>
      ) : null}

      {!canPublish && canEdit ? (
        <div className="banner" style={{ marginBottom: 12 }}>
          <span style={{ flex: 1 }}>
            Content editor mode — you can save drafts and media. Publish / schedule needs a
            publisher key.
          </span>
        </div>
      ) : null}

      <div className="panel2">
        <div className="stackv">
          {sections.map((s, i) => (
            <div className="card" key={s.key}>
              <div className="row between">
                <div>
                  <span className="pill brand">{s.type}</span>
                  <h3 style={{ marginTop: 8 }}>{s.key}</h3>
                  <p className="muted small">order {i}</p>
                </div>
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    disabled={i === 0 || pending || !canEdit}
                    onClick={() => move(s.key, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    disabled={i === sections.length - 1 || pending || !canEdit}
                    onClick={() => move(s.key, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm${s.visible ? " btn-ghost" : " btn-primary"}`}
                    disabled={pending || !canEdit}
                    onClick={() =>
                      setSections((list) =>
                        list.map((x) => (x.key === s.key ? { ...x, visible: !x.visible } : x)),
                      )
                    }
                  >
                    {s.visible ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              <pre
                style={{
                  marginTop: 12,
                  background: "var(--surface)",
                  padding: 14,
                  borderRadius: 12,
                  overflow: "auto",
                  fontSize: 13,
                  maxHeight: 220,
                  opacity: s.visible ? 1 : 0.45,
                }}
              >
                {JSON.stringify(s.data, null, 2)}
              </pre>
            </div>
          ))}
        </div>

        <div className="stackv">
          <div className="card soft stackv">
            <h3>Schedule</h3>
            <label className="f">
              Publish at
              <input
                type="datetime-local"
                value={scheduleAt}
                disabled={!canPublish}
                onChange={(e) => setScheduleAt(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={pending || !scheduleAt || !canPublish}
              title={canPublish ? undefined : "Publisher (ADMIN) only"}
              onClick={() => void persist("schedule")}
            >
              Schedule publish
            </button>
          </div>
          <div className="card stackv">
            <h3>Revisions</h3>
            <p className="small muted">
              Persisted to <code>.data/cms/pages.json</code> (Prisma when DATABASE_URL is set).
            </p>
            <div className="list">
              {revisions.length === 0 ? (
                <p className="muted small">No revisions yet — save a draft to create one.</p>
              ) : (
                revisions.map((r) => (
                  <div key={r.id} className="li">
                    <div className="grow">
                      <div className="t">{r.note}</div>
                      <div className="s">{new Date(r.createdAt).toLocaleString()}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      disabled={pending || !canEdit}
                      onClick={() => void persist("restore", { revisionId: r.id })}
                    >
                      Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="card">
            <h3>Roles</h3>
            <div className="kv" style={{ marginTop: 10 }}>
              <div>
                <span>Content editor</span>
                <b>ANALYST · drafts + media</b>
              </div>
              <div>
                <span>Publisher</span>
                <b>ADMIN · publish / schedule</b>
              </div>
              <div>
                <span>Your role</span>
                <b>{me?.label ?? "…"}</b>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
