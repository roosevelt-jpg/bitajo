"use client";

import { useCallback, useEffect, useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { StatusMessage } from "@/components/ui";
import { cmsFetch } from "@/lib/cms/cms-fetch";

type FaqItem = {
  id: string;
  category: string;
  question: string;
  answer: string;
  order: number;
  visible: boolean;
  showOnHome: boolean;
};

type HelpCategory = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  iconKey: string;
  order: number;
};

type LegalDoc = {
  slug: string;
  title: string;
  version: string;
  effectiveAt: string;
  status: "DRAFT" | "PUBLISHED";
  sections: Array<{ heading: string; body: string }>;
};

export function CollectionsEditor() {
  const { can } = useCmsMe();
  const canEdit = can("edit_draft");
  const canPublishLegal = can("edit_legal_publish");
  const [tab, setTab] = useState<"faqs" | "help" | "legal">("faqs");
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [help, setHelp] = useState<HelpCategory[]>([]);
  const [legal, setLegal] = useState<Record<string, LegalDoc>>({});
  const [legalSlug, setLegalSlug] = useState("terms");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await cmsFetch("/api/cms/collections");
      const data = (await res.json()) as {
        faqs: FaqItem[];
        helpCategories: HelpCategory[];
        legal: Record<string, LegalDoc>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setFaqs(data.faqs);
      setHelp(data.helpCategories);
      setLegal(data.legal);
      setLegalSlug((prev) => (data.legal[prev] ? prev : Object.keys(data.legal)[0] ?? "terms"));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function publish() {
    setBusy(true);
    setToast(null);
    try {
      const nextLegal = canPublishLegal
        ? legal
        : Object.fromEntries(
            Object.entries(legal).map(([slug, doc]) => [
              slug,
              { ...doc, status: "DRAFT" as const },
            ]),
          );
      const res = await cmsFetch("/api/cms/collections", {
        method: "PUT",
        body: JSON.stringify({ faqs, helpCategories: help, legal: nextLegal }),
      });
      const data = (await res.json()) as { error?: string; legal?: Record<string, LegalDoc> };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      if (data.legal) setLegal(data.legal);
      setToast(
        canPublishLegal
          ? "Collections saved"
          : "Collections saved (legal kept as draft — publisher required)",
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  function addFaq() {
    setFaqs([
      ...faqs,
      {
        id: `faq_${Date.now().toString(36)}`,
        category: "general",
        question: "New question",
        answer: "Answer…",
        order: (faqs.at(-1)?.order ?? 0) + 10,
        visible: true,
        showOnHome: false,
      },
    ]);
  }

  const doc = legal[legalSlug];

  return (
    <>
      <div className="pagettl">
        <div>
          <h1>Collections</h1>
          <p>FAQs, help categories and legal docs shared across marketing pages.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !canEdit}
          onClick={() => void publish()}
        >
          Save
        </button>
      </div>

      {toast ? <StatusMessage kind="ok">{toast}</StatusMessage> : null}
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}

      <div className="seg" style={{ marginBottom: 12 }}>
        {(
          [
            ["faqs", "FAQs"],
            ["help", "Help topics"],
            ["legal", "Legal"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "on" : undefined}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? <p className="muted">Loading…</p> : null}

      {!loading && tab === "faqs" ? (
        <>
          <div className="row" style={{ marginBottom: 8 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={addFaq}>
              Add FAQ
            </button>
          </div>
          <div className="stackv" style={{ gap: 12 }}>
            {faqs.map((f, idx) => (
              <div key={f.id} className="card stackv">
                <div className="row between">
                  <code>{f.id}</code>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setFaqs(faqs.filter((x) => x.id !== f.id))}
                  >
                    Remove
                  </button>
                </div>
                <label className="f">
                  Question
                  <input
                    value={f.question}
                    onChange={(e) => {
                      const next = [...faqs];
                      next[idx] = { ...f, question: e.target.value };
                      setFaqs(next);
                    }}
                  />
                </label>
                <label className="f">
                  Answer
                  <textarea
                    rows={3}
                    value={f.answer}
                    onChange={(e) => {
                      const next = [...faqs];
                      next[idx] = { ...f, answer: e.target.value };
                      setFaqs(next);
                    }}
                  />
                </label>
                <div className="row" style={{ flexWrap: "wrap", gap: 12 }}>
                  <label className="f" style={{ maxWidth: 160 }}>
                    Category
                    <input
                      value={f.category}
                      onChange={(e) => {
                        const next = [...faqs];
                        next[idx] = { ...f, category: e.target.value };
                        setFaqs(next);
                      }}
                    />
                  </label>
                  <label className="f" style={{ maxWidth: 100 }}>
                    Order
                    <input
                      type="number"
                      value={f.order}
                      onChange={(e) => {
                        const next = [...faqs];
                        next[idx] = { ...f, order: Number(e.target.value) };
                        setFaqs(next);
                      }}
                    />
                  </label>
                  <label className="row between" style={{ gap: 8 }}>
                    <span>Visible</span>
                    <input
                      type="checkbox"
                      className="switch"
                      checked={f.visible}
                      onChange={(e) => {
                        const next = [...faqs];
                        next[idx] = { ...f, visible: e.target.checked };
                        setFaqs(next);
                      }}
                    />
                  </label>
                  <label className="row between" style={{ gap: 8 }}>
                    <span>Show on home</span>
                    <input
                      type="checkbox"
                      className="switch"
                      checked={f.showOnHome}
                      onChange={(e) => {
                        const next = [...faqs];
                        next[idx] = { ...f, showOnHome: e.target.checked };
                        setFaqs(next);
                      }}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : null}

      {!loading && tab === "help" ? (
        <div className="stackv" style={{ gap: 12 }}>
          {help.map((h, idx) => (
            <div key={h.id} className="card stackv">
              <div className="grid2" style={{ gap: 12 }}>
                <label className="f">
                  Title
                  <input
                    value={h.title}
                    onChange={(e) => {
                      const next = [...help];
                      next[idx] = { ...h, title: e.target.value };
                      setHelp(next);
                    }}
                  />
                </label>
                <label className="f">
                  Subtitle
                  <input
                    value={h.subtitle}
                    onChange={(e) => {
                      const next = [...help];
                      next[idx] = { ...h, subtitle: e.target.value };
                      setHelp(next);
                    }}
                  />
                </label>
                <label className="f">
                  Icon key
                  <input
                    value={h.iconKey}
                    onChange={(e) => {
                      const next = [...help];
                      next[idx] = { ...h, iconKey: e.target.value };
                      setHelp(next);
                    }}
                  />
                </label>
                <label className="f">
                  Slug
                  <input
                    value={h.slug}
                    onChange={(e) => {
                      const next = [...help];
                      next[idx] = { ...h, slug: e.target.value };
                      setHelp(next);
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {!loading && tab === "legal" && doc ? (
        <>
          <div className="seg" style={{ marginBottom: 12 }}>
            {Object.values(legal).map((d) => (
              <button
                key={d.slug}
                type="button"
                className={legalSlug === d.slug ? "on" : undefined}
                onClick={() => setLegalSlug(d.slug)}
              >
                {d.title}
              </button>
            ))}
          </div>
          <div className="card stackv">
            <div className="grid2" style={{ gap: 12 }}>
              <label className="f">
                Title
                <input
                  value={doc.title}
                  onChange={(e) =>
                    setLegal({
                      ...legal,
                      [legalSlug]: { ...doc, title: e.target.value },
                    })
                  }
                />
              </label>
              <label className="f">
                Version
                <input
                  value={doc.version}
                  onChange={(e) =>
                    setLegal({
                      ...legal,
                      [legalSlug]: { ...doc, version: e.target.value },
                    })
                  }
                />
              </label>
              <label className="f">
                Effective
                <input
                  type="date"
                  value={doc.effectiveAt}
                  onChange={(e) =>
                    setLegal({
                      ...legal,
                      [legalSlug]: { ...doc, effectiveAt: e.target.value },
                    })
                  }
                />
              </label>
              <label className="f">
                Status
                <select
                  value={doc.status}
                  disabled={!canPublishLegal}
                  title={
                    canPublishLegal ? undefined : "Publisher (ADMIN) required to publish legal"
                  }
                  onChange={(e) =>
                    setLegal({
                      ...legal,
                      [legalSlug]: {
                        ...doc,
                        status: e.target.value as LegalDoc["status"],
                      },
                    })
                  }
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                </select>
              </label>
            </div>
            <p className="note">Edit published legal copy here. Changes go live after you save.</p>
            {doc.sections.map((s, idx) => (
              <div key={idx} className="stackv" style={{ gap: 8 }}>
                <label className="f">
                  Heading
                  <input
                    value={s.heading}
                    onChange={(e) => {
                      const sections = [...doc.sections];
                      sections[idx] = { ...s, heading: e.target.value };
                      setLegal({ ...legal, [legalSlug]: { ...doc, sections } });
                    }}
                  />
                </label>
                <label className="f">
                  Body
                  <textarea
                    rows={3}
                    value={s.body}
                    onChange={(e) => {
                      const sections = [...doc.sections];
                      sections[idx] = { ...s, body: e.target.value };
                      setLegal({ ...legal, [legalSlug]: { ...doc, sections } });
                    }}
                  />
                </label>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ justifySelf: "start" }}
              onClick={() =>
                setLegal({
                  ...legal,
                  [legalSlug]: {
                    ...doc,
                    sections: [...doc.sections, { heading: "New section", body: "" }],
                  },
                })
              }
            >
              Add section
            </button>
          </div>
        </>
      ) : null}
    </>
  );
}
