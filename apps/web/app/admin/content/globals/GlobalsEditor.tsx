"use client";

import { useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { StatusMessage } from "@/components/ui";
import { cmsFetch } from "@/lib/cms/cms-fetch";
import type { CmsGlobals } from "@/lib/cms/types";

export function GlobalsEditor({ initial }: { initial: CmsGlobals }) {
  const { can } = useCmsMe();
  const canEdit = can("edit_draft");
  const [globals, setGlobals] = useState<CmsGlobals>(initial);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function publish() {
    setBusy(true);
    setToast(null);
    setError(null);
    try {
      const res = await cmsFetch("/api/cms/globals", {
        method: "PUT",
        body: JSON.stringify({ globals }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setToast("Globals saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  const ann = globals.announcement ?? {
    enabled: false,
    text: "",
    href: "/",
    endsAt: "",
  };

  return (
    <>
      <div className="pagettl">
        <div>
          <h1>Navigation and globals</h1>
          <p>Header, footer, announcement bar and contact details shown on every page.</p>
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

      <div className="grid2">
        <div className="card stackv">
          <h3>Header links</h3>
          {globals.header.links.map((l, idx) => (
            <div key={idx} className="grid2" style={{ gap: 8 }}>
              <label className="f">
                Label
                <input
                  value={l.label}
                  onChange={(e) => {
                    const links = [...globals.header.links];
                    links[idx] = { ...l, label: e.target.value };
                    setGlobals({ ...globals, header: { ...globals.header, links } });
                  }}
                />
              </label>
              <label className="f">
                Href
                <input
                  value={l.href}
                  onChange={(e) => {
                    const links = [...globals.header.links];
                    links[idx] = { ...l, href: e.target.value };
                    setGlobals({ ...globals, header: { ...globals.header, links } });
                  }}
                />
              </label>
            </div>
          ))}
          <div className="grid2" style={{ gap: 8 }}>
            <label className="f">
              Login label
              <input
                value={globals.header.loginLabel}
                onChange={(e) =>
                  setGlobals({
                    ...globals,
                    header: { ...globals.header, loginLabel: e.target.value },
                  })
                }
              />
            </label>
            <label className="f">
              CTA label
              <input
                value={globals.header.ctaLabel}
                onChange={(e) =>
                  setGlobals({
                    ...globals,
                    header: { ...globals.header, ctaLabel: e.target.value },
                  })
                }
              />
            </label>
          </div>
        </div>

        <div className="card stackv">
          <h3>Announcement bar</h3>
          <label className="row between">
            <span>Show on site</span>
            <input
              type="checkbox"
              className="switch"
              checked={ann.enabled}
              onChange={(e) =>
                setGlobals({
                  ...globals,
                  announcement: { ...ann, enabled: e.target.checked },
                })
              }
            />
          </label>
          <label className="f">
            Text
            <input
              value={ann.text}
              onChange={(e) =>
                setGlobals({
                  ...globals,
                  announcement: { ...ann, text: e.target.value },
                })
              }
            />
          </label>
          <div className="grid2" style={{ gap: 12 }}>
            <label className="f">
              Link
              <input
                value={ann.href}
                onChange={(e) =>
                  setGlobals({
                    ...globals,
                    announcement: { ...ann, href: e.target.value },
                  })
                }
              />
            </label>
            <label className="f">
              Ends
              <input
                type="date"
                value={ann.endsAt ?? ""}
                onChange={(e) =>
                  setGlobals({
                    ...globals,
                    announcement: { ...ann, endsAt: e.target.value },
                  })
                }
              />
            </label>
          </div>
        </div>

        <div className="card stackv">
          <h3>Contact and app links</h3>
          <label className="f">
            Support email
            <input
              value={globals.contact.email}
              onChange={(e) =>
                setGlobals({
                  ...globals,
                  contact: { ...globals.contact, email: e.target.value },
                })
              }
            />
          </label>
          <label className="f">
            Office
            <input
              value={globals.contact.office}
              onChange={(e) =>
                setGlobals({
                  ...globals,
                  contact: { ...globals.contact, office: e.target.value },
                })
              }
            />
          </label>
          <label className="f">
            App Store URL
            <input
              value={globals.contact.appStoreUrl ?? ""}
              onChange={(e) =>
                setGlobals({
                  ...globals,
                  contact: { ...globals.contact, appStoreUrl: e.target.value },
                })
              }
            />
          </label>
          <label className="f">
            Google Play URL
            <input
              value={globals.contact.playStoreUrl ?? ""}
              onChange={(e) =>
                setGlobals({
                  ...globals,
                  contact: { ...globals.contact, playStoreUrl: e.target.value },
                })
              }
            />
          </label>
        </div>

        <div className="card stackv">
          <h3>Footer disclaimer</h3>
          <textarea
            rows={5}
            value={globals.footer.disclaimer}
            onChange={(e) =>
              setGlobals({
                ...globals,
                footer: { ...globals.footer, disclaimer: e.target.value },
              })
            }
          />
          <label className="f">
            Tagline
            <input
              value={globals.footer.tagline}
              onChange={(e) =>
                setGlobals({
                  ...globals,
                  footer: { ...globals.footer, tagline: e.target.value },
                })
              }
            />
          </label>
          <label className="f">
            CTA heading
            <input
              value={globals.ctaBand.heading}
              onChange={(e) =>
                setGlobals({
                  ...globals,
                  ctaBand: { ...globals.ctaBand, heading: e.target.value },
                })
              }
            />
          </label>
          <label className="f">
            CTA body
            <input
              value={globals.ctaBand.body}
              onChange={(e) =>
                setGlobals({
                  ...globals,
                  ctaBand: { ...globals.ctaBand, body: e.target.value },
                })
              }
            />
          </label>
        </div>
      </div>
    </>
  );
}
