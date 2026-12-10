import type { CmsPage } from "../types";

/** Seeded home page — copy from design/bitajo-ui/site.html#home */
export const HOME_PAGE: CmsPage = {
  slug: "home",
  title: "Home",
  template: "MARKETING",
  status: "PUBLISHED",
  seo: {
    title: "BITAJO — Your dollars, crypto and naira in one app",
    description:
      "Get paid in USD, hold stablecoins, convert at clear rates and cash out to Nigerian banks in minutes.",
  },
  sections: [
    {
      key: "home.hero",
      type: "hero",
      order: 10,
      visible: true,
      data: {
        background: "brand",
        badge: "New: virtual USD cards for online payments",
        headline: "Your dollars, crypto and naira in one app.",
        lead: "Get paid in USD, hold stablecoins, convert at clear rates and cash out to any Nigerian bank in minutes.",
        primaryCta: { label: "Create free account", href: "/signup" },
        secondaryCta: { label: "See today's rates", href: "/rates" },
        trustPoints: [
          { iconKey: "shield", text: "Licensed partners, KYC verified" },
          { iconKey: "clock", text: "Payouts in about 5 minutes" },
          { iconKey: "lock", text: "2FA and cold storage" },
        ],
        media: "phoneMockup",
        floatingCards: [
          { title: "₦1,598,000 sent", subtitle: "to GTBank · 2 min ago", iconKey: "check" },
          { title: "1 USDT = ₦1,585.22", subtitle: "Rate locked for 30s", iconKey: "usdt" },
        ],
      },
    },
    {
      key: "home.ticker",
      type: "rateTicker",
      order: 20,
      visible: true,
      data: {
        assets: ["BTC", "ETH", "USDT", "USDC", "SOL", "BNB", "TRX"],
      },
    },
    {
      key: "home.calculator",
      type: "rateCalculator",
      order: 30,
      visible: true,
      data: {
        background: "white",
        heading: "Know exactly what lands in your account.",
        body: "Rates update every 30 seconds and include our fee. What you see is what you get, with no surprise deductions at payout.",
        fromAssets: ["USDT", "USDC", "BTC", "ETH", "SOL", "USD"],
        toCurrencies: ["NGN", "GHS", "KES", "USD"],
        defaultAmount: "500",
        ctaLabel: "Lock this rate and start",
        ctaHref: "/signup",
        highlightRows: [
          { symbol: "USDT", label: "USDT to Naira", sublabel: "TRC20, ERC20, BEP20" },
          { symbol: "BTC", label: "Bitcoin to Naira", sublabel: "On-chain and Lightning" },
          { symbol: "USD", label: "USD account to Naira", sublabel: "ACH and wire deposits" },
        ],
        note: "Sample rates for the prototype — live prices come from pricing tables.",
      },
    },
    {
      key: "home.features",
      type: "featureGrid",
      order: 40,
      visible: true,
      data: {
        background: "surface",
        heading: "One wallet for everything money does.",
        linkLabel: "All features",
        linkHref: "/personal",
        items: [
          { iconKey: "swap", title: "Buy, sell and swap crypto", body: "BTC, ETH, USDT, USDC, SOL, BNB and TRX at one clear rate.", style: "brand" },
          { iconKey: "building", title: "USD account", body: "Your own US account details to get paid by clients and platforms abroad.", style: "lime" },
          { iconKey: "card", title: "Virtual dollar card", body: "Pay for Netflix, Apple, ads and shopping in USD from your balance.", style: "ink" },
          { iconKey: "gift", title: "Gift cards", body: "Sell Amazon, Apple, Steam and more gift cards for naira, paid on approval.", style: "plain" },
          { iconKey: "bolt", title: "Bills and airtime", body: "Airtime, data, electricity, cable TV and betting top-ups in seconds.", style: "plain" },
          { iconKey: "piggy", title: "Dollar savings", body: "Lock USDT in a vault, or auto-save a little every week.", style: "plain" },
          { iconKey: "link", title: "Pay links", body: "Share a link, get paid in crypto or naira. Ideal for freelancers and shops.", style: "plain" },
          { iconKey: "users", title: "Send by @tag", body: "Free, instant transfers to any BITAJO user with just their tag.", style: "plain" },
        ],
      },
    },
    {
      key: "home.steps",
      type: "steps",
      order: 50,
      visible: true,
      data: {
        background: "white",
        heading: "Up and running in four steps.",
        items: [
          { title: "Sign up", body: "Email or phone, a password and a 6-digit PIN. Takes a minute." },
          { title: "Verify your ID", body: "BVN or NIN plus a quick selfie. Most checks clear in about 5 minutes." },
          { title: "Fund your wallet", body: "Deposit crypto, receive USD, or top up with a naira bank transfer." },
          { title: "Spend, save or cash out", body: "Convert, pay bills, use your card or withdraw to your bank." },
        ],
        ctaLabel: "Create free account",
        ctaHref: "/signup",
      },
    },
    {
      key: "home.cardSpotlight",
      type: "spotlight",
      order: 60,
      visible: true,
      data: {
        background: "lime",
        eyebrowPill: null,
        heading: "A dollar card that works where naira cards don't.",
        body: "Create a virtual USD card in seconds, fund it from crypto or naira, and freeze it with one tap.",
        ctas: [
          { label: "See card fees", href: "/card" },
          { label: "Get a card", href: "/signup" },
        ],
        visual: "virtualCards",
        reverse: true,
      },
    },
    {
      key: "home.security",
      type: "iconCards",
      order: 70,
      visible: true,
      data: {
        background: "white",
        heading: "Security you can check, not just trust.",
        body: "Your funds are held with regulated custody partners. Every login, withdrawal and new device is protected.",
        items: [
          { iconKey: "lock", title: "Cold storage", body: "Most crypto sits offline in multi-sig wallets." },
          { iconKey: "key", title: "PIN, 2FA and biometrics", body: "Required for every withdrawal." },
          { iconKey: "shield", title: "KYC and AML checks", body: "Screening on every account and payout." },
          { iconKey: "phone", title: "Device control", body: "See and log out any device from settings." },
        ],
      },
    },
    {
      key: "home.business",
      type: "codeSample",
      order: 80,
      visible: true,
      data: {
        background: "ink",
        pill: "For business",
        heading: "Accept crypto, pay out naira, through one API.",
        body: "Collections, payouts, wallets and cards for platforms, exporters and marketplaces.",
        ctas: [
          { label: "Explore the API", href: "/business" },
          { label: "Talk to sales", href: "/contact" },
        ],
        language: "http",
        code: `POST /v1/payouts
{
  "amount": 250000,
  "currency": "NGN",
  "bank_code": "058",
  "account_number": "0123456789",
  "source": "USDT"
}
→ 201 { "status": "processing" }`,
      },
    },
    {
      key: "home.faq",
      type: "faqList",
      order: 90,
      visible: true,
      data: {
        background: "white",
        heading: "Questions people ask first.",
        body: "More in the help centre.",
        helpHref: "/help",
        items: [
          {
            question: "How long does a naira payout take?",
            answer:
              "Most payouts reach Nigerian banks in about 5 minutes. Some banks take up to 30 minutes at busy times.",
          },
          {
            question: "What do I need to verify my account?",
            answer:
              "Your BVN or NIN, a government ID and a selfie. Higher limits ask for proof of address.",
          },
          {
            question: "What are the fees?",
            answer:
              "Trades include a small spread shown in the rate. Network fees for crypto withdrawals are shown before you confirm. See pricing.",
          },
          {
            question: "Which networks do you support for USDT?",
            answer: "TRC20, ERC20, BEP20 and Solana. Always match the network when sending.",
          },
        ],
      },
    },
  ],
};
