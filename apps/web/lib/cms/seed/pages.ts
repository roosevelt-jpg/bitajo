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
    "Buy and sell prices across your corridors, refreshed as the market moves.",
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
          body: "Buy and sell prices across active corridors, refreshed as the market moves. Our fee is included in the rate.",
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
          body: "Choose a virtual card colour after verification, or order a physical multi-currency card delivered to you. Fund it from crypto, USD, cedis or naira.",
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
            { service: "Physical multi-currency card", fee: "$15.00", notes: "Delivery after KYC L2" },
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
      {
        heading: "1. Who we are",
        body: "Sawa is operated by the Sawa group for customers in Africa and worldwide. Wallets, crypto convert, USD receiving, cards, gift cards, bills and peer transfers are delivered through licensed banking, custody, card issuing and payout partners. Support: support@sawamoney.com. Product availability depends on your country and verification tier.",
      },
      {
        heading: "2. Eligibility and accounts",
        body: "You must be 18 or older, provide accurate identity and contact details, and keep them current. One person may hold one primary personal account unless we agree otherwise. Business accounts need valid company documents and authorised signatories. We may refuse, suspend or close an account where eligibility, sanctions, fraud or AML checks fail.",
      },
      {
        heading: "3. Services",
        body: "Sawa provides multi-currency wallets, crypto buy/sell/swap, USD receiving details, virtual and physical cards, gift-card cash-out, airtime and bills, and @tag peer transfers. Features can differ by corridor. Partner banks and mobile-money operators settle local payouts; card networks settle card spend.",
      },
      {
        heading: "4. Verification, fees and limits",
        body: "Email and phone unlock basic use. Higher limits, withdrawals and cards require KYC. Cobalt virtual cards need Level 1. Metal virtual and physical multi-currency cards need Level 2. Physical cards carry a delivery fee shown at order. Live fees and limits appear in Pricing and in the app before you confirm.",
      },
      {
        heading: "5. Security and devices",
        body: "You must protect passwords, OTPs and devices. We bind trusted devices, record login location and device fingerprints, and may require step-up checks for new devices or unusual activity. Freeze lost cards in the app immediately.",
      },
      {
        heading: "6. Prohibited use",
        body: "You may not use Sawa for fraud, sanctions evasion, money laundering, terrorist financing, illegal goods or services, or to abuse promotions. We may reverse transfers, freeze balances and report activity to competent authorities.",
      },
      {
        heading: "7. Liability and disputes",
        body: "Partner rails can delay or decline a transfer. Crypto prices move; confirmed market orders settle at the locked rate shown. Raise complaints in Help or by email. Governing law follows the customer terms published for your market.",
      },
    ],
  },
  privacy: {
    slug: "privacy",
    title: "Privacy policy",
    sections: [
      {
        heading: "1. Who controls your data",
        body: "Sawa is the controller for personal data collected through sawamoney.com, the Sawa apps and related APIs. Licensed banking, card, KYC and payout partners act as processors or independent controllers for settlement and compliance. Contact privacy questions at support@sawamoney.com.",
      },
      {
        heading: "2. Data we collect",
        body: "Account data: name, email, phone, country, @tag and profile photo. Verification data: government ID images, selfie, date of birth, address and screening results. Money data: balances, deposits, converts, payouts, card authorisations, gift-card submissions and support tickets. Security data: IP address, approximate city, region, country, timezone, locale, user agent, device fingerprint and area code from your phone number. We store an IMEI only when the client platform actually supplies a valid 14–16 digit value; browsers do not expose IMEI and we do not invent one.",
      },
      {
        heading: "3. How we use data",
        body: "We use personal data to open and operate your account, authenticate logins (including QR device pairing), meet KYC and AML duties, set card product eligibility and spend limits, detect unusual devices or locations, process payments, send service messages, and improve reliability. Marketing messages need a separate opt-in where required by law.",
      },
      {
        heading: "4. Sharing",
        body: "We share data with identity vendors, card issuers, banking and mobile-money partners, cloud hosts and, when required, regulators or law enforcement. We do not sell personal data. International transfers use contractual safeguards appropriate to the destination.",
      },
      {
        heading: "5. Retention",
        body: "Active account data is kept while you use Sawa. KYC files, transaction records and security logs are retained for the period required by applicable AML and financial-services law after closure, then deleted or anonymised where the law allows.",
      },
      {
        heading: "6. Your rights",
        body: "Depending on your country, you may request access, correction, deletion, restriction or portability, and you may object to certain processing. Rights under the Nigeria Data Protection Act, Ghana’s Data Protection Act and similar laws apply, subject to legal record-keeping duties. You can also close your account in Settings or through support.",
      },
      {
        heading: "7. Security measures",
        body: "We use encrypted transport, hashed secrets for QR pairing, device binding, session controls, staff access controls and monitoring for unusual login patterns. No method is perfect; report suspected compromise immediately so we can freeze cards and rotate sessions.",
      },
    ],
  },
  aml: {
    slug: "aml",
    title: "AML and KYC policy",
    sections: [
      {
        heading: "Customer due diligence",
        body: "Accounts start with email and phone checks. Level 1 unlocks higher daily limits and cobalt virtual cards after basic identity checks. Level 2 requires government ID, a selfie, address evidence where required, and sanctions and PEP screening before metal virtual cards, physical cards and larger withdrawals.",
      },
      {
        heading: "Ongoing monitoring",
        body: "We monitor transactions, corridors and login telemetry for unusual patterns. We may delay a payout, request more information, freeze an account, or file a suspicious activity report with the competent authority.",
      },
      {
        heading: "Record keeping and partners",
        body: "KYC files and transaction records are retained for the period required by applicable AML law after the account closes. Licensed partners may run additional checks before issuing cards or settling local payouts.",
      },
    ],
  },
  cookies: {
    slug: "cookies",
    title: "Cookies",
    sections: [
      {
        heading: "Cookies we use",
        body: "Essential cookies keep you signed in, remember trusted devices and store security settings needed for fraud checks. Preference cookies store theme and language. Analytics cookies help us understand which marketing pages are used so we can improve them.",
      },
      {
        heading: "Control",
        body: "You can block non-essential cookies in your browser. Essential cookies are required for login, QR device pairing, device binding and fraud checks. Clearing cookies signs you out of remembered sessions on that browser.",
      },
    ],
  },
  risk: {
    slug: "risk",
    title: "Risk disclosure",
    sections: [
      {
        heading: "Crypto risk",
        body: "Crypto prices can fall as well as rise. Crypto is not legal tender and is not protected by deposit insurance. You can lose some or all of the value you hold. Network fees and confirmation times vary by chain.",
      },
      {
        heading: "Operational risk",
        body: "Payouts depend on partner banks, mobile-money operators and card networks. A transfer can be delayed, reversed or declined if compliance checks fail or a rail is unavailable. Live rates move with the market until you lock a quote.",
      },
      {
        heading: "Card and device risk",
        body: "Card spend is capped by your verification tier and product limits. Physical cards can be lost or stolen—freeze the card in the app and contact support immediately. New devices may need a fresh login or QR pairing before full access is restored.",
      },
    ],
  },
};
