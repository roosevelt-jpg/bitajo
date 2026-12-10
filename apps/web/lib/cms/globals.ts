import type { CmsGlobals } from "./types";

export const DEFAULT_GLOBALS: CmsGlobals = {
  header: {
    links: [
      { label: "Personal", href: "/personal" },
      { label: "Business", href: "/business" },
      { label: "Rates", href: "/rates" },
      { label: "Card", href: "/card" },
      { label: "Pricing", href: "/pricing" },
      { label: "Help", href: "/help" },
    ],
    loginLabel: "Log in",
    loginHref: "/login",
    ctaLabel: "Get started",
    ctaHref: "/signup",
  },
  footer: {
    tagline: "Dollar, crypto and cedis/naira in one app.",
    columns: [
      {
        title: "Products",
        links: [
          { label: "Personal", href: "/personal" },
          { label: "USD card", href: "/card" },
          { label: "Rates", href: "/rates" },
          { label: "Pricing", href: "/pricing" },
        ],
      },
      {
        title: "Business",
        links: [
          { label: "API", href: "/business" },
          { label: "Payouts", href: "/business" },
          { label: "Sales", href: "/contact" },
        ],
      },
      {
        title: "Company",
        links: [
          { label: "About", href: "/about" },
          { label: "Help centre", href: "/help" },
          { label: "Contact", href: "/contact" },
        ],
      },
      {
        title: "Legal",
        links: [
          { label: "Terms", href: "/legal/terms" },
          { label: "Privacy", href: "/legal/privacy" },
          { label: "AML policy", href: "/legal/aml" },
          { label: "Risk disclosure", href: "/legal/risk" },
        ],
      },
    ],
    disclaimer:
      "BITAJO is a technology company, not a bank. Banking and custody services are provided by licensed partners. Crypto assets are volatile and not legal tender. © 2026 BITAJO.",
  },
  announcement: {
    enabled: true,
    text: "Zero fees on USDT sells this weekend",
    href: "/pricing",
    endsAt: "2026-12-14",
  },
  ctaBand: {
    heading: "Open your free account today.",
    body: "Takes about 3 minutes. Verification in about 5.",
    primaryCta: { label: "Sign up on web", href: "/signup" },
  },
  contact: {
    email: "support@bitajo.app",
    office: "Lagos, Nigeria",
    appStoreUrl: "/signup",
    playStoreUrl: "/signup",
  },
};
