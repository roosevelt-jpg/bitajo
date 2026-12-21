import { listFaqs, listHelpCategories } from "./collections-store";
import { hydratePageSections } from "./hydrate-sections";
import { rewriteDeveloperDocsCopy } from "./rewrite-developer-docs";
import type { CmsPage } from "./types";

/** Server-only: resolve collection-backed sections before render. */
export function preparePageForRender(page: CmsPage): CmsPage {
  const faqs = listFaqs({ visibleOnly: true }).map((f) => ({
    question: f.question,
    answer: f.answer,
    showOnHome: f.showOnHome,
  }));
  const help = listHelpCategories().map((c) => ({
    iconKey: c.iconKey,
    title: c.title,
    subtitle: c.subtitle,
    slug: c.slug,
  }));
  return rewriteDeveloperDocsCopy(hydratePageSections(page, { faqs, help }));
}
