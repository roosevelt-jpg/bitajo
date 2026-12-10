"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MarketingPageView } from "@/components/cms/MarketingPage";
import { cmsFetch } from "@/lib/cms/cms-fetch";
import { hydratePageSections } from "@/lib/cms/hydrate-sections";
import type { CmsGlobals, CmsPage } from "@/lib/cms/types";

export function DraftPreviewClient({ slug }: { slug: string }) {
  const [page, setPage] = useState<CmsPage | null>(null);
  const [globals, setGlobals] = useState<CmsGlobals | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const [pageRes, globalsRes, collectionsRes] = await Promise.all([
          cmsFetch(`/api/cms/pages/${encodeURIComponent(slug)}`),
          cmsFetch("/api/cms/globals"),
          cmsFetch("/api/cms/collections"),
        ]);
        const pageData = (await pageRes.json()) as { page?: CmsPage; error?: string };
        const globalsData = (await globalsRes.json()) as {
          globals?: CmsGlobals;
          error?: string;
        };
        const collectionsData = (await collectionsRes.json()) as {
          faqs?: Array<{ question: string; answer: string; showOnHome?: boolean; visible?: boolean }>;
          helpCategories?: Array<{ iconKey: string; title: string; subtitle: string }>;
          error?: string;
        };
        if (!pageRes.ok) throw new Error(pageData.error ?? "Failed to load page");
        if (!globalsRes.ok) throw new Error(globalsData.error ?? "Failed to load globals");
        if (!pageData.page || !globalsData.globals) throw new Error("Missing preview data");
        if (!cancelled) {
          const faqs = (collectionsData.faqs ?? [])
            .filter((f) => f.visible !== false)
            .map((f) => ({
              question: f.question,
              answer: f.answer,
              showOnHome: Boolean(f.showOnHome),
            }));
          const help = collectionsData.helpCategories ?? [];
          const previewPage = hydratePageSections(
            {
              ...pageData.page,
              sections: pageData.page.sections
                .filter((s) => s.visible)
                .slice()
                .sort((a, b) => a.order - b.order),
            },
            { faqs, help },
          );
          setPage(previewPage);
          setGlobals(globalsData.globals);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Preview failed");
          setPage(null);
          setGlobals(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="body" style={{ padding: 40 }}>
        <p className="muted">Loading draft preview…</p>
      </div>
    );
  }

  if (error || !page || !globals) {
    return (
      <div className="body" style={{ padding: 40 }}>
        <h1>Draft preview</h1>
        <p className="muted">{error ?? "Not found"}</p>
        <p className="small muted">
          Set your staff key on <Link href="/ops">/ops</Link>, then reload.
        </p>
      </div>
    );
  }

  return (
    <>
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "#0b1220",
          color: "#e8ecf8",
          padding: "10px 16px",
          display: "flex",
          gap: 12,
          alignItems: "center",
          borderBottom: "1px solid #243049",
        }}
      >
        <strong style={{ fontSize: 13 }}>Draft preview</strong>
        <span className="pill brand">{page.status}</span>
        <span className="muted small" style={{ flex: 1 }}>
          {page.slug} · not indexed · staff only
        </span>
        <Link className="btn btn-sm btn-ghost" href={`/admin/content/${page.slug}`}>
          Edit
        </Link>
        <Link
          className="btn btn-sm btn-ghost"
          href={page.slug === "home" ? "/" : `/${page.slug}`}
        >
          Live
        </Link>
      </div>
      <MarketingPageView page={page} globals={globals} />
    </>
  );
}
