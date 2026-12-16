import type { CmsPage } from "../types";
import { HOME_PAGE } from "./home";

function page(
  slug: string,
  title: string,
  seoTitle: string,
  seoDesc: string,
  sections: CmsPage["sections"],
): CmsPage {
  return {
    slug,
    title,
    template: "MARKETING",
    status: "PUBLISHED",
    seo: { title: seoTitle, description: seoDesc },
    sections,
  };
}

export const SEED_PAGES: Record<string, CmsPage> = {
  home: HOME_PAGE,
  personal: page(
    "personal",
    "Personal",
    "Sawa Personal — crypto, USD, bills and more",
    "Receive from abroad, trade crypto, pay bills and spend in dollars.",
    [
      {
        key: "personal.header",
        type: "pageHeader",
        order: 10,
        visible: true,
        data: {
          background: "surface",
          backgroundImage: "/cms-media/seed/hero-personal.jpg",
          heroTone: "dark",
          heading: "Everything your money needs, in one wallet.",
          body: "Receive from abroad, trade crypto, pay bills and spend in dollars, without switching apps.",
          ctaLabel: "Open an account",
          ctaHref: "/signup",
        },
      },
      {
        key: "personal.crypto",
        type: "spotlight",
        order: 20,
        visible: true,
        data: {
          background: "white",
          eyebrowPill: "Crypto",
          heading: "Buy, sell and swap seven assets.",
          body: "Rates are locked for 30 seconds when you confirm, so the amount you see is the amount you get.",
          bullets: [
            "BTC, ETH, USDT, USDC, SOL, BNB, TRX",
            "Deposit on TRC20, ERC20, BEP20, Solana and Lightning",
            "Price alerts and recurring buys",
          ],
          visual: "assetList",
          reverse: false,
          ctas: [],
        },
      },
      {
        key: "personal.usd",
        type: "spotlight",
        order: 30,
        visible: true,
        data: {
          background: "white",
          eyebrowPill: "USD account",
          heading: "Get paid by clients abroad.",
          body: "Receive ACH and wire payments from Upwork, Deel, Payoneer and US clients. Keep dollars or convert to Cedis or Naira when the rate suits you.",
          visual: "usdAccountCard",
          reverse: true,
          ctas: [],
        },
      },
      {
        key: "personal.more",
        type: "iconCards",
        order: 40,
        visible: true,
        data: {
          background: "white",
          heading: null,
          body: null,
          items: [
            { iconKey: "gift", title: "Gift cards to local cash", body: "Upload the card, see the Cedis or Naira rate up front, get paid once it's checked." },
            { iconKey: "bolt", title: "Bills and airtime", body: "MTN, Airtel, Glo, 9mobile, DStv, GOtv, IKEDC, EKEDC and more." },
            { iconKey: "piggy", title: "Dollar vaults", body: "Set a goal, lock USDT for 30 to 365 days. Auto-save weekly or monthly." },
            { iconKey: "link", title: "Pay links", body: "One link for invoices and shop orders." },
            { iconKey: "users", title: "Free @tag transfers", body: "Send crypto, Cedis or Naira to any Sawa user instantly." },
            { iconKey: "star", title: "Rewards", body: "Earn cash back when friends complete their first trade." },
          ],
        },
      },
    ],
  ),
  business: page(
    "business",
    "Business",
    "Sawa for business — APIs for payouts and wallets",
    "Accept crypto, pay out Cedis or Naira, through one API.",
    [
      {
        key: "business.hero",
        type: "hero",
        order: 10,
        visible: true,
        data: {
          background: "ink",
          backgroundImage: "/cms-media/seed/hero-business.jpg",
          heroTone: "dark",
          badge: "Sawa for business",
          headline: "Crypto collections and Cedis / Naira payouts for your platform.",
          lead: "One API and dashboard to accept stablecoins, hold USD and pay suppliers, staff and users across Ghana and Nigeria.",
          primaryCta: { label: "Talk to sales", href: "/contact" },
          secondaryCta: { label: "Explore products", href: "/business#products" },
          trustPoints: [],
          media: null,
        },
      },
      {
        key: "business.products",
        type: "featureGrid",
        order: 20,
        visible: true,
        data: {
          background: "white",
          heading: "Products",
          linkLabel: null,
          linkHref: null,
          items: [
            { iconKey: "send", title: "Payouts API", body: "Bulk naira, cedi and shilling payouts funded from stablecoins.", style: "plain", href: "/business/payouts" },
            { iconKey: "wallet", title: "Wallets API", body: "Unique deposit addresses per customer with webhooks on confirmation.", style: "plain", href: "/business/wallets" },
            { iconKey: "card", title: "Cards API", body: "Issue USD virtual cards to your users or team, with spend controls.", style: "plain", href: "/business/cards" },
            { iconKey: "swap", title: "On and off ramp", body: "Crypto to fiat and fiat to crypto with quoted, locked rates.", style: "plain", href: "/business/ramp" },
            { iconKey: "bolt", title: "Bills API", body: "Airtime, data, power and TV for your users, settled in one balance.", style: "plain", href: "/business/bills" },
            { iconKey: "link", title: "Checkout widget", body: "Drop-in crypto checkout for websites and invoices.", style: "plain", href: "/business/checkout" },
            { iconKey: "bolt", title: "Plugins and embeds", body: "WordPress, Shopify, WooCommerce, React — ready checkout plugins.", style: "plain", href: "/business/plugins" },
          ],
        },
      },
      {
        key: "business.dev",
        type: "codeSample",
        order: 30,
        visible: true,
        data: {
          background: "surface",
          pill: null,
          heading: "Built for developers.",
          body: "REST API with JSON request/response fields, idempotency keys, signed webhooks, sandbox wallets, checkout embed, and OpenAPI.",
          ctas: [
            { label: "Browse endpoints JSON", href: "/api/developers/endpoints" },
            { label: "Talk to sales", href: "/contact" },
          ],
          language: "bash",
          code: `curl https://api.sawamoney.com/v1/business/sandbox/payouts \\
  -H "Authorization: Bearer bj_test_…" \\
  -H "Content-Type: application/json" \\
  -d '{"amountMinor":"100000","bankCode":"058","accountNumber":"0123456789","accountName":"Ada Okafor","idempotencyKey":"payout-1001"}'`,
        },
      },
    ],
  ),
  rates: page(
    "rates",
    "Rates",
    "Sawa rates — today's buy and sell prices",
    "Buy and sell prices across your corridors, updated every 30 seconds.",
    [
      {
        key: "rates.header",
        type: "pageHeader",
        order: 10,
        visible: true,
        data: {
          background: "surface",
          backgroundImage: "/cms-media/seed/hero-rates.jpg",
          heroTone: "dark",
          heading: "Today's rates",
          body: "Buy and sell prices across active corridors, updated every 30 seconds. Our fee is included in the rate.",
        },
      },
      {
        key: "rates.table",
        type: "ratesTable",
        order: 20,
        visible: true,
        data: {
          background: "white",
          assets: ["BTC", "ETH", "USDT", "USDC", "SOL", "BNB", "TRX"],
          ctaLabel: "Trade",
          ctaHref: "/signup",
          calculator: {
            heading: "Convert",
            defaultAmount: "500",
            fromAssets: ["USDT", "USDC", "BTC", "ETH", "SOL", "BNB", "TRX", "USD"],
            toCurrencies: ["USD"],
            ctaLabel: "Start trading",
            ctaHref: "/signup",
            note: "Switch corridors anytime. Live mid-market rates refresh automatically; spreads apply when you trade.",
          },
        },
      },
    ],
  ),
  card: page(
    "card",
    "Card",
    "Sawa USD card — virtual dollar payments",
    "Create a premium virtual USD card in seconds and spend online.",
    [
      {
        key: "card.hero",
        type: "spotlight",
        order: 10,
        visible: true,
        data: {
          background: "lime",
          backgroundImage: "/cms-media/seed/hero-card.jpg",
          heroTone: "dark",
          heading: "The USD card for online payments.",
          body: "Create a premium card in seconds. Fund it from crypto, USD, cedis or naira. Spend anywhere Visa and Mastercard are accepted online.",
          ctas: [{ label: "Get your card", href: "/signup" }],
          visual: "virtualCards",
          reverse: false,
        },
      },
      {
        key: "card.fees",
        type: "priceTable",
        order: 20,
        visible: true,
        data: {
          background: "white",
          heading: "Card fees",
          body: "Simple and shown before you pay.",
          rows: [
            { service: "Card creation", fee: "$2.00", notes: "" },
            { service: "Monthly maintenance", fee: "$1.00", notes: "" },
            { service: "Funding the card", fee: "1% (min $0.50)", notes: "" },
            { service: "Declined transaction", fee: "$0.30", notes: "" },
            { service: "Spending limit", fee: "$10,000 / month", notes: "" },
          ],
          note: "Indicative fees. Set live amounts in admin pricing.",
        },
      },
    ],
  ),
  pricing: page(
    "pricing",
    "Pricing",
    "Sawa pricing — fees and tier limits",
    "No account fees. You pay only when you move money.",
    [
      {
        key: "pricing.header",
        type: "pageHeader",
        order: 10,
        visible: true,
        data: {
          background: "surface",
          backgroundImage: "/cms-media/seed/hero-pricing.jpg",
          heroTone: "light",
          heading: "Pricing",
          body: "No account fees. You pay only when you move money, and you see it before you confirm.",
        },
      },
      {
        key: "pricing.table",
        type: "priceTable",
        order: 20,
        visible: true,
        data: {
          background: "white",
          heading: null,
          rows: [
            { service: "Account, wallets, USD account details", fee: "Free", notes: "No monthly fee" },
            { service: "Buy, sell, swap crypto", fee: "0.8% spread", notes: "Included in the rate shown" },
            { service: "@tag transfers", fee: "Free", notes: "Instant, to any Sawa user" },
            { service: "Naira bank withdrawal", fee: "₦50", notes: "Free for the first 3 each month" },
            { service: "Cedis MoMo / bank withdrawal", fee: "GH₵1", notes: "Corridor fees shown at checkout" },
            { service: "Crypto withdrawal", fee: "Network fee", notes: "Shown live before you confirm" },
            { service: "USD account deposit", fee: "1% (max $20)", notes: "ACH and wire" },
            { service: "Gift card sale", fee: "In rate", notes: "Rate shown per card and country" },
            { service: "Bills and airtime", fee: "Free", notes: "Some billers add a convenience fee" },
          ],
          note: "Indicative fees and limits. Confirm in admin pricing before launch.",
        },
      },
      {
        key: "pricing.tiers",
        type: "tierCards",
        order: 30,
        visible: true,
        data: {
          background: "white",
          items: [
            { title: "Starter", subtitle: "Tier 1, email and phone", limit: "₦200k", limitLabel: "daily limit", style: "plain" },
            { title: "Verified", subtitle: "Tier 2, BVN or NIN + selfie", limit: "₦5m", limitLabel: "daily limit", style: "brand" },
            { title: "Pro", subtitle: "Tier 3, proof of address", limit: "₦50m", limitLabel: "daily limit", style: "plain" },
          ],
        },
      },
    ],
  ),
  about: page(
    "about",
    "About",
    "About Sawa",
    "Money should move as fast as the people who earn it.",
    [
      {
        key: "about.hero",
        type: "hero",
        order: 10,
        visible: true,
        data: {
          background: "brand",
          backgroundImage: "/cms-media/seed/hero-about.jpg",
          heroTone: "dark",
          badge: null,
          headline: "Money should move as fast as the people who earn it.",
          lead: "Sawa helps freelancers, traders and families across Africa get paid globally, hold value in dollars and spend locally.",
          primaryCta: { label: "Get started", href: "/signup" },
          secondaryCta: null,
          trustPoints: [],
          media: null,
        },
      },
      {
        key: "about.values",
        type: "iconCards",
        order: 20,
        visible: true,
        data: {
          background: "white",
          heading: null,
          body: null,
          items: [
            { iconKey: "percent", title: "Clear prices", body: "Every rate includes our fee. No hidden spreads at payout." },
            { iconKey: "bolt", title: "Fast by default", body: "Automated payouts and 24/7 monitoring, so money lands in minutes." },
            { iconKey: "shield", title: "Built to be safe", body: "Licensed partners, KYC on every account and funds held in custody." },
          ],
        },
      },
    ],
  ),
  help: page(
    "help",
    "Help",
    "Sawa help centre",
    "How can we help?",
    [
      {
        key: "help.header",
        type: "pageHeader",
        order: 10,
        visible: true,
        data: {
          background: "surface",
          backgroundImage: "/cms-media/seed/hero-help.jpg",
          heroTone: "light",
          heading: "How can we help?",
          body: "Search articles or browse topics below.",
          showSearch: true,
          align: "center",
        },
      },
      {
        key: "help.categories",
        type: "helpCategories",
        order: 20,
        visible: true,
        data: {
          background: "white",
          fromCollection: true,
          items: [],
        },
      },
      {
        key: "help.faq",
        type: "faqList",
        order: 30,
        visible: true,
        data: {
          background: "white",
          heading: null,
          body: null,
          fromCollection: "all",
          items: [],
        },
      },
      {
        key: "help.askAi",
        type: "askAi",
        order: 40,
        visible: true,
        data: {
          background: "surface",
        },
      },
    ],
  ),
  contact: page(
    "contact",
    "Contact",
    "Contact Sawa",
    "Support, partnerships or business accounts.",
    [
      {
        key: "contact.header",
        type: "pageHeader",
        order: 10,
        visible: true,
        data: {
          background: "surface",
          backgroundImage: "/cms-media/seed/hero-help.jpg",
          heroTone: "light",
          heading: "Talk to us",
          body: "Support, partnerships or business accounts. We reply within one working day.",
        },
      },
      {
        key: "contact.form",
        type: "contactForm",
        order: 20,
        visible: true,
        data: {
          background: "white",
          topics: ["Support", "Business / API", "Partnership", "Press"],
          successMessage: "Message sent. We'll reply by email.",
          channels: [
            { iconKey: "chat", title: "Live chat", body: "In the app, 24/7" },
            { iconKey: "mail", title: "Email", body: "support@sawamoney.com" },
            { iconKey: "building", title: "Office", body: "Lagos, Nigeria" },
          ],
        },
      },
    ],
  ),
};

export const LEGAL_DOCS: Record<
  string,
  { slug: string; title: string; sections: Array<{ heading: string; body: string }> }
> = {
  terms: {
    slug: "terms",
    title: "Terms of use",
    sections: [
      { heading: "1. Who we are", body: "Company name, registration number, registered address and regulators. Placeholder for counsel." },
      { heading: "2. Eligibility", body: "Age, residency and verification requirements." },
      { heading: "3. Services", body: "Wallets, trading, USD accounts, cards, gift cards, bills." },
      { heading: "4. Fees and limits", body: "Reference to the pricing page and tier limits." },
      { heading: "5. Prohibited use", body: "Fraud, sanctioned parties, illegal goods." },
      { heading: "6. Liability and disputes", body: "Governing law and how complaints are handled." },
    ],
  },
  privacy: {
    slug: "privacy",
    title: "Privacy policy",
    sections: [
      { heading: "Data we collect", body: "Identity, device, transaction and support data." },
      { heading: "How we use it", body: "To verify you, prevent fraud and provide the service." },
      { heading: "Your rights", body: "Access, correction and deletion under NDPA and applicable law." },
    ],
  },
  aml: {
    slug: "aml",
    title: "AML and KYC policy",
    sections: [
      { heading: "Customer due diligence", body: "Tiered KYC, sanctions and PEP screening." },
      { heading: "Monitoring", body: "Transaction monitoring and suspicious activity reporting." },
    ],
  },
  cookies: {
    slug: "cookies",
    title: "Cookies",
    sections: [
      { heading: "Cookies we use", body: "Essential, analytics and preference cookies." },
    ],
  },
  risk: {
    slug: "risk",
    title: "Risk disclosure",
    sections: [
      { heading: "Crypto risk", body: "Prices can fall as well as rise. Crypto is not legal tender and may not be protected by deposit insurance." },
    ],
  },
};
