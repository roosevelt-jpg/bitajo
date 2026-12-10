"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { CmsPage } from "@/lib/cms/types";

type Status = "DRAFT" | "PUBLISHED" | "SCHEDULED";

type Revision = {
  id: string;
  label: string;
  at: string;
  status: Status;
};

export function EditorClient({
  page,
  liveHref,
}: {
  page: CmsPage;
  liveHref: string;
}) {
  const [status, setStatus] = useState<Status>("PUBLISHED");
  const [scheduleAt, setScheduleAt] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [revisions, setRevisions] = useState<Revision[]>([
    {
      id: "rev-seed",
      label: "Seed publish",
      at: new Date().toISOString(),
      status: "PUBLISHED",
    },
  ]);
  const [sections, setSections] = useState(
    page.sections.map((s) => ({ ...s, visible: true })),
  );

  const visibleCount = useMemo(() => sections.filter((s) => s.visible).length, [sections]);

  function saveDraft() {
    setStatus("DRAFT");
    setRevisions((r) => [
      {
        id: `rev-${Date.now()}`,
        label: "Saved draft",
        at: new Date().toISOString(),
        status: "DRAFT",
      },
      ...r,
    ]);
    setMessage("Draft saved locally. Prisma persist wires next.");
  }

  function publishNow() {
    setStatus("PUBLISHED");
    setRevisions((r) => [
      {
        id: `rev-${Date.now()}`,
        label: "Published",
        at: new Date().toISOString(),
        status: "PUBLISHED",
      },
      ...r,
    ]);
    setMessage("Marked published (seed still serves live until DB write path lands).");
  }

  function schedule() {
    if (!scheduleAt) {
      setMessage("Pick a schedule time first.");
      return;
    }
    setStatus("SCHEDULED");
    setRevisions((r) => [
      {
        id: `rev-${Date.now()}`,
        label: `Scheduled ${scheduleAt}`,
        at: new Date().toISOString(),
        status: "SCHEDULED",
      },
      ...r,
    ]);
    setMessage(`Scheduled for ${scheduleAt}. Cron publish lands with Prisma.`);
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
            <span className={`pill${status === "PUBLISHED" ? " up" : status === "SCHEDULED" ? " brand" : ""}`}>
              {status}
            </span>
          </p>
        </div>
        <div className="row">
          <Link className="btn btn-ghost" href={liveHref} target="_blank">
            Preview live
          </Link>
          <button type="button" className="btn btn-ghost" onClick={saveDraft}>
            Save draft
          </button>
          <button type="button" className="btn btn-primary" onClick={publishNow}>
            Publish now
          </button>
        </div>
      </div>

      {message ? (
        <div className="banner brand">
          <span style={{ flex: 1 }}>{message}</span>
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
                  <button type="button" className="btn btn-sm btn-ghost" disabled={i === 0} onClick={() => move(s.key, -1)}>
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    disabled={i === sections.length - 1}
                    onClick={() => move(s.key, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm${s.visible ? " btn-ghost" : " btn-primary"}`}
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
                onChange={(e) => setScheduleAt(e.target.value)}
              />
            </label>
            <button type="button" className="btn btn-ghost" onClick={schedule}>
              Schedule publish
            </button>
          </div>
          <div className="card stackv">
            <h3>Revisions</h3>
            <p className="small muted">Local session history until CmsPageRevision persist is wired.</p>
            <div className="list">
              {revisions.map((r) => (
                <div key={r.id} className="li">
                  <div className="grow">
                    <div className="t">{r.label}</div>
                    <div className="s">{new Date(r.at).toLocaleString()}</div>
                  </div>
                  <span className="pill">{r.status}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h3>Roles</h3>
            <div className="kv" style={{ marginTop: 10 }}>
              <div>
                <span>Content editor</span>
                <b>Draft + media</b>
              </div>
              <div>
                <span>Publisher</span>
                <b>Publish / schedule</b>
              </div>
              <div>
                <span>Audit</span>
                <b>Coming with Prisma writes</b>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
