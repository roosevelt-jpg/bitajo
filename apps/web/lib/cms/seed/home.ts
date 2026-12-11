import type { CmsPage } from "../types";

/** Seeded home page — copy from design/bitajo-ui/site.html#home */
export const HOME_PAGE: CmsPage = {
  slug: "home",
  title: "Home",
  template: "MARKETING",
  status: "PUBLISHED",
  seo: {
    title: "BITAJO — Your dollar, crypto and cedis/naira in one app",
    description:
      "Get paid in USD, hold stablecoins, convert at clear rates and cash out to Ghana or Nigeria in minutes.",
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
        headline: "Your dollar, crypto and cedis/naira in one app.",
        lead: "Get paid in USD, hold stablecoins, convert at clear rates and cash out to Ghana or Nigeria in minutes.",
        primaryCta: { label: "Create free account", href: "/signup" },
        secondaryCta: { label: "See today's rates", href: "/rates" },
        trustPoints: [
          { iconKey: "shield", text: "Licensed partners, KYC verified" },
          { iconKey: "clock", text: "Payouts in about 5 minutes" },
          { iconKey: "lock", text: "2FA and cold storage" },
        ],
        media: "imageSlider",
        slides: [
          {
            mockup: "wallet",
            src: "/cms-media/seed/home_hero_phone.svg",
            alt: "BITAJO app — wallets with USD, USDT, cedis and naira",
            caption: "Crypto + USD wallet",
          },
          {
            mockup: "rates",
            src: "/cms-media/seed/home_hero_rates.svg",
            alt: "Convert USDT to Cedis and Naira at live rates",
            caption: "USDT → Cedis & Naira",
          },
          {
            mockup: "card",
            src: "/cms-media/seed/home_hero_card.svg",
            alt: "BITAJO virtual USD Visa card",
            caption: "Virtual USD cards",
          },
          {
            mockup: "crypto",
            src: "/cms-media/seed/home_hero_crypto.svg",
            alt: "Crypto markets and MoMo cash out",
            caption: "Crypto & cash out",
          },
          {
            mockup: "giftcards",
            src: "/cms-media/seed/home_hero_giftcards.svg",
            alt: "Gift cards, MoMo airtime and bill pay",
            caption: "Gift cards & bills",
          },
        ],
        floatingCards: [
          { title: "GH₵7,700 sent", subtitle: "to MTN MoMo · 2 min ago", iconKey: "check" },
          { title: "1 USDT = GH₵15.32", subtitle: "Rate locked for 30s", iconKey: "usdt" },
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
        toCurrencies: ["USD"],
        defaultAmount: "500",
        ctaLabel: "Lock this rate and start",
        ctaHref: "/signup",
        highlightRows: [
          {
            symbol: "USDT",
            label: "USDT to Cedis",
            sublabel: "TRC20, ERC20, BEP20 → GHS",
            quote: "GHS",
          },
          {
            symbol: "USDT",
            label: "USDT to Naira",
            sublabel: "TRC20, ERC20, BEP20 → NGN",
            quote: "NGN",
          },
          {
            symbol: "USDT",
            label: "USDT to Canada",
            sublabel: "TRC20, ERC20, BEP20 → CAD",
            quote: "CAD",
          },
          {
            symbol: "USDT",
            label: "USDT to UAE",
            sublabel: "TRC20, ERC20, BEP20 → AED",
            quote: "AED",
          },
        ],
        note: "Live mid-market rates refresh automatically. Spreads apply when you trade. Convert across Ghana, Nigeria, Canada, and UAE corridors.",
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
          { iconKey: "gift", title: "Gift cards", body: "Sell Amazon, Apple, Steam and more for Cedis or Naira, paid on approval.", style: "plain" },
          { iconKey: "bolt", title: "Bills and airtime", body: "Airtime, data, electricity, cable TV and betting top-ups in Ghana and Nigeria.", style: "plain" },
          { iconKey: "piggy", title: "Dollar savings", body: "Lock USDT in a vault, or auto-save a little every week.", style: "plain" },
          { iconKey: "link", title: "Pay links", body: "Share a link, get paid in crypto, Cedis or Naira. Ideal for freelancers and shops.", style: "plain" },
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
          { title: "Verify your ID", body: "Ghana Card / BVN or NIN plus a quick selfie. Most checks clear in about 5 minutes." },
          { title: "Fund your wallet", body: "Deposit crypto, receive USD, or top up with MoMo / local bank transfer." },
          { title: "Spend, save or cash out", body: "Convert to Cedis or Naira, pay bills, use your card or withdraw." },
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
        heading: "A dollar card that works where local cards don't.",
        body: "Create a premium virtual USD card in seconds, fund it from crypto, cedis or naira, and freeze it with one tap.",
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
        heading: "Accept crypto, pay out Cedis or Naira, through one API.",
        body: "Collections, payouts, wallets and cards for platforms, exporters and marketplaces across Ghana and Nigeria.",
        ctas: [
          { label: "Explore the API", href: "/business" },
          { label: "Talk to sales", href: "/contact" },
        ],
        language: "http",
        code: `POST /v1/payouts
{
  "amount": 250000,
  "currency": "GHS",
  "bank_code": "MTN",
  "account_number": "0241234567",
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
        fromCollection: "home",
        items: [],
      },
    },
  ],
};
