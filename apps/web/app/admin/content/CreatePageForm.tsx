"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCmsMe } from "@/components/admin/CmsRoleBadge";
import { StatusMessage } from "@/components/ui";
import { cmsFetch } from "@/lib/cms/cms-fetch";
import type { CmsGlobals } from "@/lib/cms/types";

export function CreatePageForm() {
  const router = useRouter();
  const { can } = useCmsMe();
  const canPublish = can("publish");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [place, setPlace] = useState<"none" | "header" | "footer">("header");
  const [column, setColumn] = useState("Products");
  const [position, setPosition] = useState<"first" | "last">("last");
  const [columns, setColumns] = useState<string[]>(["Products", "Business", "Company", "Legal"]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void cmsFetch("/api/cms/globals")
      .then((res) => res.json())
      .then((data: { globals?: CmsGlobals }) => {
        const titles = data.globals?.footer.columns.map((col) => col.title) ?? [];
        if (titles.length) {
          setColumns(titles);
          setColumn(titles[0]!);
        }
      })
      .catch(() => undefined);
  }, []);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const res = await cmsFetch("/api/cms/pages", {
        method: "POST",
        body: JSON.stringify({
          title,
          slug: slug || undefined,
          menu: { place, column: place === "footer" ? column : undefined, position },
        }),
      });
      const data = (await res.json()) as { error?: string; page?: { slug: string } };
      if (!res.ok || !data.page) throw new Error(data.error ?? "Could not create the page");
      router.push(`/admin/content/${data.page.slug}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the page");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card stackv" style={{ marginBottom: 16 }}>
      <h3>New page</h3>
      <p className="muted" style={{ margin: 0 }}>
        Create a page, put it in the header or a footer menu, and choose whether it comes first or last.
      </p>
      {error ? <StatusMessage kind="error">{error}</StatusMessage> : null}
      <div className="grid2" style={{ gap: 12 }}>
        <label className="f">
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Fees" />
        </label>
        <label className="f">
          Address
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="fees"
          />
        </label>
        <label className="f">
          Menu
          <select value={place} onChange={(e) => setPlace(e.target.value as typeof place)}>
            <option value="header">Header</option>
            <option value="footer">Footer</option>
            <option value="none">Not in a menu yet</option>
          </select>
        </label>
        {place === "footer" ? (
          <label className="f">
            Footer column
            <select value={column} onChange={(e) => setColumn(e.target.value)}>
              {columns.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="f">
            Order
            <select value={position} onChange={(e) => setPosition(e.target.value as typeof position)}>
              <option value="first">First</option>
              <option value="last">Last</option>
            </select>
          </label>
        )}
        {place === "footer" ? (
          <label className="f">
            Order
            <select value={position} onChange={(e) => setPosition(e.target.value as typeof position)}>
              <option value="first">First</option>
              <option value="last">Last</option>
            </select>
          </label>
        ) : null}
      </div>
      <button
        type="button"
        className="btn btn-primary"
        disabled={!canPublish || busy || !title.trim()}
        onClick={() => void create()}
      >
        {busy ? "Creating…" : "Create page"}
      </button>
    </div>
  );
}
