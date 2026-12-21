export type Cta = { label: string; href: string };

export type SectionBackground = "white" | "surface" | "brand" | "lime" | "ink";

export type CmsSection = {
  key: string;
  type: string;
  order: number;
  visible: boolean;
  data: Record<string, unknown>;
};

export type CmsPage = {
  slug: string;
  title: string;
  template: "MARKETING" | "LEGAL" | "HELP_ARTICLE" | "AUTH" | "APP";
  status: "DRAFT" | "PUBLISHED" | "SCHEDULED" | "ARCHIVED";
  publishAt?: string;
  seo: {
    title: string;
    description: string;
    noindex?: boolean;
  };
  sections: CmsSection[];
};

export type NavLink = { label: string; href: string };
export type FooterColumn = { title: string; links: NavLink[] };

export type CmsGlobals = {
  header: {
    links: NavLink[];
    loginLabel: string;
    loginHref: string;
    ctaLabel: string;
    ctaHref: string;
  };
  announcement?: {
    enabled: boolean;
    text: string;
    href: string;
    endsAt?: string;
    messages?: string[];
  };
  footer: {
    tagline: string;
    columns: FooterColumn[];
    disclaimer: string;
  };
  ctaBand: {
    heading: string;
    body: string;
    primaryCta: Cta;
  };
  contact: {
    email: string;
    office: string;
    appStoreUrl?: string;
    playStoreUrl?: string;
  };
};
