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
  const [seo, setSeo] = useState({ ...initial.seo });
  const [selectedKey, setSelectedKey] = useState(initial.sections[0]?.key ?? "");
  const [jsonDraft, setJsonDraft] = useState(
    JSON.stringify(initial.sections[0]?.data ?? {}, null, 2),
  );
  const [jsonError, setJsonError] = useState<string | null>(null);

  const visibleCount = useMemo(() => sections.filter((s) => s.visible).length, [sections]);
  const draftPreviewHref = `/preview/${page.slug}`;
  const selected = sections.find((s) => s.key === selectedKey) ?? sections[0];
  const quick = useMemo(() => {
    try {
      return JSON.parse(jsonDraft) as Record<string, unknown>;
    } catch {
      return null;
    }
  }, [jsonDraft]);

  function selectSection(key: string) {
    // Flush current JSON into sections before switching
    if (selected && canEdit) {
      try {
        const parsed = JSON.parse(jsonDraft) as Record<string, unknown>;
        setSections((list) =>
          list.map((s) => (s.key === selected.key ? { ...s, data: parsed } : s)),
        );
        setJsonError(null);
      } catch {
        /* keep draft when switching if invalid — warn */
        setJsonError("Current JSON invalid — discarded on switch");
      }
    }
    const next = sections.find((s) => s.key === key);
    setSelectedKey(key);
    setJsonDraft(JSON.stringify(next?.data ?? {}, null, 2));
  }

  function applyJsonDraft(): Record<string, unknown> | null {
    try {
      const parsed = JSON.parse(jsonDraft) as Record<string, unknown>;
      setJsonError(null);
      return parsed;
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : "Invalid JSON");
      return null;
    }
  }

  async function persist(action: "save" | "publish" | "schedule" | "draft" | "restore", extra?: {
    revisionId?: string;
    note?: string;
  }) {
    setPending(true);
    setMessage(null);
    try {
      let nextSections = sections.map((s, order) => ({ ...s, order }));
      if (action !== "restore") {
        const parsed = applyJsonDraft();
        if (parsed === null) {
          throw new Error("Fix section JSON before saving");
        }
        nextSections = sections.map((s, order) => {
          if (selected && s.key === selected.key) {
            return { ...s, order, data: parsed };
          }
          return { ...s, order };
        });
      }
      const nextPage: CmsPage = {
        ...page,
        seo,
        status:
          action === "publish"
            ? "PUBLISHED"
            : action === "draft"
              ? "DRAFT"
              : action === "schedule"
                ? "SCHEDULED"
                : page.status,
        sections: nextSections,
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
      };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      if (data.page) {
        setPage(data.page);
        setStatus(data.page.status);
        setSeo({ ...data.page.seo });
        const sorted = data.page.sections.slice().sort((a, b) => a.order - b.order);
        setSections(sorted);
        const keep = sorted.find((s) => s.key === selectedKey) ?? sorted[0];
        setSelectedKey(keep?.key ?? "");
        setJsonDraft(JSON.stringify(keep?.data ?? {}, null, 2));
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

  function updateTopString(
    field: "headline" | "lead" | "heading" | "body" | "badge" | "backgroundImage",
    value: string,
  ) {
    if (!selected) return;
    try {
      const data = { ...(JSON.parse(jsonDraft) as Record<string, unknown>) };
      data[field] = value;
      setJsonDraft(JSON.stringify(data, null, 2));
      setSections((list) =>
        list.map((s) => (s.key === selected.key ? { ...s, data } : s)),
      );
      setJsonError(null);
    } catch {
      setJsonError("Invalid JSON — use raw editor");
    }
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
            Content editor mode — drafts and media only. Publish / schedule needs a publisher key.
          </span>
        </div>
      ) : null}

      <div className="panel2">
        <div className="stackv">
          {sections.map((s, i) => (
            <button
              type="button"
              key={s.key}
              className="card"
              style={{
                textAlign: "left",
                cursor: "pointer",
                outline: selected?.key === s.key ? "2px solid var(--brand)" : undefined,
                opacity: s.visible ? 1 : 0.55,
              }}
              onClick={() => selectSection(s.key)}
            >
              <div className="row between">
                <div>
                  <span className="pill brand">{s.type}</span>
                  <h3 style={{ marginTop: 8 }}>{s.key}</h3>
                  <p className="muted small">order {i}</p>
                </div>
                <div className="row" onClick={(e) => e.stopPropagation()}>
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
            </button>
          ))}
        </div>

        <div className="stackv">
          {selected ? (
            <div className="card stackv">
              <h3>
                Edit · {selected.key}{" "}
                <span className="pill brand" style={{ marginLeft: 8 }}>
                  {selected.type}
                </span>
              </h3>
              {quick && ("headline" in quick || "heading" in quick || "lead" in quick || "body" in quick || "badge" in quick) ? (
                <div className="stackv" style={{ gap: 10 }}>
                  {"badge" in quick && typeof quick.badge === "string" ? (
                    <label className="f">
                      Badge
                      <input
                        value={String(quick.badge)}
                        disabled={!canEdit || pending}
                        onChange={(e) => updateTopString("badge", e.target.value)}
                      />
                    </label>
                  ) : null}
                  {"headline" in quick && typeof quick.headline === "string" ? (
                    <label className="f">
                      Headline
                      <input
                        value={String(quick.headline)}
                        disabled={!canEdit || pending}
                        onChange={(e) => updateTopString("headline", e.target.value)}
                      />
                    </label>
                  ) : null}
                  {"heading" in quick && typeof quick.heading === "string" ? (
                    <label className="f">
                      Heading
                      <input
                        value={String(quick.heading)}
                        disabled={!canEdit || pending}
                        onChange={(e) => updateTopString("heading", e.target.value)}
                      />
                    </label>
                  ) : null}
                  {"lead" in quick && typeof quick.lead === "string" ? (
                    <label className="f">
                      Lead
                      <textarea
                        rows={3}
                        value={String(quick.lead)}
                        disabled={!canEdit || pending}
                        onChange={(e) => updateTopString("lead", e.target.value)}
                      />
                    </label>
                  ) : null}
                  {"body" in quick && typeof quick.body === "string" ? (
                    <label className="f">
                      Body
                      <textarea
                        rows={3}
                        value={String(quick.body)}
                        disabled={!canEdit || pending}
                        onChange={(e) => updateTopString("body", e.target.value)}
                      />
                    </label>
                  ) : null}
                  {"backgroundImage" in quick || selected.type === "hero" || selected.type === "pageHeader" ? (
                    <label className="f">
                      Background image URL
                      <input
                        value={String(quick.backgroundImage ?? "")}
                        disabled={!canEdit || pending}
                        onChange={(e) => updateTopString("backgroundImage", e.target.value)}
                      />
                    </label>
                  ) : null}
                  {selected.type === "hero" ? (
                    <div className="stackv" style={{ gap: 8 }}>
                      <label className="f">
                        Hero media
                        <select
                          value={String(quick.media ?? "phoneMockup")}
                          disabled={!canEdit || pending}
                          onChange={(e) => {
                            const media = e.target.value;
                            const next: Record<string, unknown> = { ...quick, media };
                            if (media === "imageSlider" && !Array.isArray(quick.slides)) {
                              next.slides = [
                                {
                                  mockup: "wallet",
                                  src: "/cms-media/seed/home_hero_phone.svg",
                                  alt: "Sawa product",
                                  caption: "Crypto + USD wallet",
                                },
                              ];
                            }
                            setJsonDraft(JSON.stringify(next, null, 2));
                            if (selected) {
                              setSections((list) =>
                                list.map((s) =>
                                  s.key === selected.key ? { ...s, data: next } : s,
                                ),
                              );
                            }
                          }}
                        >
                          <option value="phoneMockup">Phone mockup</option>
                          <option value="imageSlider">Product image slider</option>
                        </select>
                      </label>
                      {String(quick.media) === "imageSlider" && Array.isArray(quick.slides) ? (
                        <div className="stackv" style={{ gap: 10 }}>
                          <p className="small muted" style={{ margin: 0 }}>
                            Replace slide image URLs from the{" "}
                            <Link href="/admin/content/media" target="_blank">
                              media library
                            </Link>
                            .
                          </p>
                          {(
                            quick.slides as Array<{
                              src?: string;
                              alt?: string;
                              caption?: string;
                              mockup?: string;
                            }>
                          ).map((slide, idx) => (
                              <div key={idx} className="card soft stackv" style={{ padding: 12 }}>
                                <label className="f">
                                  Slide {idx + 1} product mockup
                                  <select
                                    value={String(slide.mockup ?? "")}
                                    disabled={!canEdit || pending}
                                    onChange={(e) => {
                                      const slides = [
                                        ...(quick.slides as Array<Record<string, string>>),
                                      ];
                                      const mockup = e.target.value;
                                      slides[idx] = {
                                        ...slides[idx],
                                        mockup,
                                        src:
                                          slides[idx].src ||
                                          `/cms-media/seed/home_hero_${mockup === "wallet" ? "phone" : mockup}.svg`,
                                      };
                                      const next = { ...quick, slides };
                                      setJsonDraft(JSON.stringify(next, null, 2));
                                      setSections((list) =>
                                        list.map((s) =>
                                          s.key === selected.key ? { ...s, data: next } : s,
                                        ),
                                      );
                                    }}
                                  >
                                    <option value="">Image URL only</option>
                                    <option value="wallet">Wallet</option>
                                    <option value="rates">Rates / convert</option>
                                    <option value="card">Virtual card</option>
                                    <option value="crypto">Crypto markets</option>
                                    <option value="giftcards">Gift cards &amp; bills</option>
                                  </select>
                                </label>
                                <label className="f">
                                  Slide {idx + 1} image URL (CMS media fallback)
                                  <input
                                    value={String(slide.src ?? "")}
                                    disabled={!canEdit || pending}
                                    onChange={(e) => {
                                      const slides = [
                                        ...(quick.slides as Array<Record<string, string>>),
                                      ];
                                      slides[idx] = { ...slides[idx], src: e.target.value };
                                      const next = { ...quick, slides };
                                      setJsonDraft(JSON.stringify(next, null, 2));
                                      setSections((list) =>
                                        list.map((s) =>
                                          s.key === selected.key ? { ...s, data: next } : s,
                                        ),
                                      );
                                    }}
                                  />
                                </label>
                                <label className="f">
                                  Caption
                                  <input
                                    value={String(slide.caption ?? "")}
                                    disabled={!canEdit || pending}
                                    onChange={(e) => {
                                      const slides = [
                                        ...(quick.slides as Array<Record<string, string>>),
                                      ];
                                      slides[idx] = { ...slides[idx], caption: e.target.value };
                                      const next = { ...quick, slides };
                                      setJsonDraft(JSON.stringify(next, null, 2));
                                      setSections((list) =>
                                        list.map((s) =>
                                          s.key === selected.key ? { ...s, data: next } : s,
                                        ),
                                      );
                                    }}
                                  />
                                </label>
                              </div>
                            ),
                          )}
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            disabled={!canEdit || pending}
                            onClick={() => {
                              const slides = [
                                ...((quick.slides as Array<Record<string, string>>) ?? []),
                                {
                                  mockup: "rates",
                                  src: "/cms-media/seed/home_hero_rates.svg",
                                  alt: "New slide",
                                  caption: "New product",
                                },
                              ];
                              const next = { ...quick, media: "imageSlider", slides };
                              setJsonDraft(JSON.stringify(next, null, 2));
                              setSections((list) =>
                                list.map((s) =>
                                  s.key === selected.key ? { ...s, data: next } : s,
                                ),
                              );
                            }}
                          >
                            Add slide
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
              <p className="small muted">
                Image keys: open the{" "}
                <Link href="/admin/content/media" target="_blank">
                  media library
                </Link>{" "}
                and paste an asset <code>key</code> or public <code>url</code> into JSON (
                <code>imageId</code> / <code>assetKey</code> / hero <code>slides[].src</code>).
              </p>
              <label className="f">
                Section JSON
                <textarea
                  rows={14}
                  value={jsonDraft}
                  disabled={!canEdit || pending}
                  onChange={(e) => {
                    setJsonDraft(e.target.value);
                    setJsonError(null);
                  }}
                  onBlur={() => {
                    const parsed = applyJsonDraft();
                    if (parsed && selected) {
                      setSections((list) =>
                        list.map((s) => (s.key === selected.key ? { ...s, data: parsed } : s)),
                      );
                    }
                  }}
                  style={{
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                    fontSize: 12,
                  }}
                />
              </label>
              {jsonError ? <p className="small" style={{ color: "var(--danger, #c0392b)" }}>{jsonError}</p> : null}
            </div>
          ) : null}

          <div className="card stackv">
            <h3>SEO</h3>
            <label className="f">
              Title
              <input
                value={seo.title}
                disabled={!canEdit || pending}
                onChange={(e) => setSeo((s) => ({ ...s, title: e.target.value }))}
              />
            </label>
            <label className="f">
              Description
              <textarea
                rows={3}
                value={seo.description}
                disabled={!canEdit || pending}
                onChange={(e) => setSeo((s) => ({ ...s, description: e.target.value }))}
              />
            </label>
            <label className="row" style={{ gap: 8 }}>
              <input
                type="checkbox"
                checked={Boolean(seo.noindex)}
                disabled={!canEdit || pending}
                onChange={(e) => setSeo((s) => ({ ...s, noindex: e.target.checked }))}
              />
              <span className="small">noindex</span>
            </label>
          </div>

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
