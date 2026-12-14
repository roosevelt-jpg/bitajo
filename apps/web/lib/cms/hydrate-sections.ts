import type { CmsPage, CmsSection } from "./types";

export type FaqItemLite = { question: string; answer: string; showOnHome?: boolean };
export type HelpCatLite = { iconKey: string; title: string; subtitle: string; slug?: string };

/** Client-safe: bake collection FAQ/help into section.data so renderers stay pure. */
export function hydratePageSections(
  page: CmsPage,
  opts: { faqs?: FaqItemLite[]; help?: HelpCatLite[] },
): CmsPage {
  const faqs = opts.faqs ?? [];
  const help = opts.help ?? [];
  return {
    ...page,
    sections: page.sections.map((section) => hydrateSection(section, faqs, help)),
  };
}

function hydrateSection(
  section: CmsSection,
  faqs: FaqItemLite[],
  help: HelpCatLite[],
): CmsSection {
  if (section.type === "faqList") {
    const fromCollection = section.data.fromCollection;
    if (!fromCollection) return section;
    const items =
      fromCollection === "home"
        ? faqs.filter((f) => f.showOnHome)
        : faqs.map(({ question, answer }) => ({ question, answer }));
    if (items.length === 0) return section;
    return {
      ...section,
      data: {
        ...section.data,
        items: items.map(({ question, answer }) => ({ question, answer })),
      },
    };
  }
  if (section.type === "helpCategories") {
    if (!section.data.fromCollection && Array.isArray(section.data.items) && section.data.items.length) {
      return section;
    }
    if (help.length === 0) return section;
    return {
      ...section,
      data: { ...section.data, items: help },
    };
  }
  return section;
}
