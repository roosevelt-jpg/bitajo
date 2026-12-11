import { AskAiPanel } from "@/components/ai/AskAiPanel";
import { SectionRenderer } from "@/components/cms/SectionRenderer";
import { SiteCtaBand, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { CmsGlobals, CmsPage } from "@/lib/cms/types";

export function MarketingPageView({
  page,
  globals,
}: {
  page: CmsPage;
  globals: CmsGlobals;
}) {
  const hasAskAi = page.sections.some((s) => s.type === "askAi");
  return (
    <>
      <SiteHeader globals={globals} />
      <main>
        {page.sections.map((section) => (
          <SectionRenderer key={section.key} section={section} />
        ))}
        {page.slug === "help" && !hasAskAi ? (
          <div className="band" style={{ background: "var(--surface)" }}>
            <div className="wrap" style={{ maxWidth: 820 }}>
              <AskAiPanel />
            </div>
          </div>
        ) : null}
      </main>
      <SiteCtaBand globals={globals} />
      <SiteFooter globals={globals} />
    </>
  );
}
