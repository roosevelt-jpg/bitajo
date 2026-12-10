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
    "BITAJO Personal — crypto, USD, bills and more",
    "Receive from abroad, trade crypto, pay bills and spend in dollars.",
    [
      {
        key: "personal.header",
        type: "pageHeader",
        order: 10,
        visible: true,
        data: {
          background: "surface",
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
          body: "Receive ACH and wire payments from Upwork, Deel, Payoneer and US clients. Keep dollars or convert to naira when the rate suits you.",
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
            { iconKey: "gift", title: "Gift cards to naira", body: "Upload the card, see the rate up front, get paid once it's checked." },
            { iconKey: "bolt", title: "Bills and airtime", body: "MTN, Airtel, Glo, 9mobile, DStv, GOtv, IKEDC, EKEDC and more." },
            { iconKey: "piggy", title: "Dollar vaults", body: "Set a goal, lock USDT for 30 to 365 days. Auto-save weekly or monthly." },
            { iconKey: "link", title: "Pay links", body: "One link for invoices and shop orders." },
            { iconKey: "users", title: "Free @tag transfers", body: "Send crypto or naira to any BITAJO user instantly." },
            { iconKey: "star", title: "Rewards", body: "Earn cash back when friends complete their first trade." },
          ],
        },
      },
    ],
  ),
  business: page(
    "business",
    "Business",
    "BITAJO for business — APIs for payouts and wallets",
    "Accept crypto, pay out naira, through one API.",
    [
      {
        key: "business.hero",
        type: "hero",
        order: 10,
        visible: true,
        data: {
          background: "ink",
          badge: "BITAJO for business",
          headline: "Crypto collections and naira payouts for your platform.",
          lead: "One API and dashboard to accept stablecoins, hold USD and pay suppliers, staff and users across Africa.",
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
            { iconKey: "send", title: "Payouts API", body: "Bulk naira, cedi and shilling payouts funded from stablecoins.", style: "plain" },
            { iconKey: "wallet", title: "Wallets API", body: "Unique deposit addresses per customer with webhooks on confirmation.", style: "plain" },
            { iconKey: "card", title: "Cards API", body: "Issue USD virtual cards to your users or team, with spend controls.", style: "plain" },
            { iconKey: "swap", title: "On and off ramp", body: "Crypto to fiat and fiat to crypto with quoted, locked rates.", style: "plain" },
            { iconKey: "bolt", title: "Bills API", body: "Airtime, data, power and TV for your users, settled in one balance.", style: "plain" },
            { iconKey: "link", title: "Checkout widget", body: "Drop-in crypto checkout for websites and invoices.", style: "plain" },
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
          body: "REST API with idempotency keys, signed webhooks, sandbox wallets, and SDKs for Node, Python and PHP.",
          ctas: [{ label: "Talk to sales", href: "/contact" }],
          language: "bash",
          code: `curl https://api.bitajo.app/v1/wallets \\
  -H "Authorization: Bearer sk_test_…" \\
  -d asset=USDT -d network=TRC20 \\
  -d customer_ref=cus_8821`,
        },
      },
    ],
  ),
  rates: page(
    "rates",
    "Rates",
    "BITAJO rates — today's buy and sell prices",
    "Buy and sell prices in naira, updated every 30 seconds.",
    [
      {
        key: "rates.header",
        type: "pageHeader",
        order: 10,
        visible: true,
        data: {
          background: "surface",
          heading: "Today's rates",
          body: "Buy and sell prices in naira, updated every 30 seconds. Our fee is included in the rate.",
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
            defaultAmount: "1000",
            fromAssets: ["USDT", "USDC", "BTC", "ETH", "SOL", "BNB", "TRX", "USD"],
            toCurrencies: ["NGN", "GHS", "KES", "USD"],
            ctaLabel: "Start trading",
            ctaHref: "/signup",
            note: "Sample rates for the prototype.",
          },
        },
      },
    ],
  ),
  card: page(
    "card",
    "Card",
    "BITAJO USD card — virtual dollar payments",
    "Create a virtual USD card in seconds and spend online.",
    [
      {
        key: "card.hero",
        type: "spotlight",
        order: 10,
        visible: true,
        data: {
          background: "lime",
          heading: "The USD card for online payments.",
          body: "Create it in seconds. Fund it from crypto, USD or naira. Spend anywhere Visa and Mastercard are accepted online.",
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
          note: "Sample fees for the prototype; set yours in admin pricing.",
        },
      },
    ],
  ),
  pricing: page(
    "pricing",
    "Pricing",
    "BITAJO pricing — fees and tier limits",
    "No account fees. You pay only when you move money.",
    [
      {
        key: "pricing.header",
        type: "pageHeader",
        order: 10,
        visible: true,
        data: {
          background: "surface",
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
            { service: "@tag transfers", fee: "Free", notes: "Instant, to any BITAJO user" },
            { service: "Naira bank withdrawal", fee: "₦50", notes: "Free for the first 3 each month" },
            { service: "Crypto withdrawal", fee: "Network fee", notes: "Shown live before you confirm" },
            { service: "USD account deposit", fee: "1% (max $20)", notes: "ACH and wire" },
            { service: "Gift card sale", fee: "In rate", notes: "Rate shown per card and country" },
            { service: "Bills and airtime", fee: "Free", notes: "Some billers add a convenience fee" },
          ],
          note: "Sample fees and limits for the prototype.",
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
    "About BITAJO",
    "Money should move as fast as the people who earn it.",
    [
      {
        key: "about.hero",
        type: "hero",
        order: 10,
        visible: true,
        data: {
          background: "brand",
          badge: null,
          headline: "Money should move as fast as the people who earn it.",
          lead: "BITAJO helps freelancers, traders and families across Africa get paid globally, hold value in dollars and spend locally.",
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
    "BITAJO help centre",
    "How can we help?",
    [
      {
        key: "help.header",
        type: "pageHeader",
        order: 10,
        visible: true,
        data: {
          background: "surface",
          heading: "How can we help?",
          body: "Search articles or browse topics below.",
          showSearch: true,
        },
      },
      {
        key: "help.categories",
        type: "helpCategories",
        order: 20,
        visible: true,
        data: {
          background: "white",
          items: [
            { iconKey: "user", title: "Account and verification", subtitle: "KYC tiers, BVN, limits" },
            { iconKey: "swap", title: "Trading", subtitle: "Rates, networks, deposits" },
            { iconKey: "send", title: "Withdrawals", subtitle: "Bank payouts, delays" },
            { iconKey: "card", title: "Cards", subtitle: "Funding, declines, freeze" },
            { iconKey: "gift", title: "Gift cards", subtitle: "Rates, rejections" },
            { iconKey: "shield", title: "Security", subtitle: "2FA, PIN, lost phone" },
          ],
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
          items: [
            { question: "I sent crypto on the wrong network. What now?", answer: "Contact support with the transaction hash. Some networks can be recovered for a fee; others cannot." },
            { question: "Why is my withdrawal pending?", answer: "Large or first-time withdrawals may be reviewed. You'll get a notification once it's approved, usually within 30 minutes." },
            { question: "How do I raise my limits?", answer: "Go to Settings, then Verification, and complete the next tier." },
            { question: "Can I reverse a transfer to the wrong bank account?", answer: "Bank transfers are final. Contact support right away and we'll ask the receiving bank to return it." },
          ],
        },
      },
    ],
  ),
  contact: page(
    "contact",
    "Contact",
    "Contact BITAJO",
    "Support, partnerships or business accounts.",
    [
      {
        key: "contact.header",
        type: "pageHeader",
        order: 10,
        visible: true,
        data: {
          background: "surface",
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
            { iconKey: "mail", title: "Email", body: "support@bitajo.app" },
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
