/** Bundled CMS defaults — overwritten by GET /api/mobile/content when online. */

export type QuickAction = {
  id: string;
  placement: "home" | "more" | "actionsSheet";
  label: string;
  iconKey: string;
  route: string;
  order: number;
  visible: boolean;
};

export type OnboardingSlide = {
  id: string;
  order: number;
  title: string;
  body: string;
  visible: boolean;
};

export type MobileAppConfig = {
  minSupportedVersion: string;
  latestVersion: string;
  forceUpdateMessage: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  featureFlags: Record<string, boolean>;
  supportHours: string;
  iosStoreUrl?: string;
  androidStoreUrl?: string;
};

export type MobileBanner = {
  id: string;
  placement: "mobile.home" | "mobile.cards" | "mobile.giftcards";
  title: string;
  body: string;
  route?: string;
  tone?: "brand" | "lime" | "warn";
  visible: boolean;
  order: number;
};

export type MediaAsset = {
  url?: string;
  width?: number;
  height?: number;
  alt?: string;
  blurhash?: string;
};

export const DEFAULT_STRINGS: Record<string, string> = {
  "mobile.splash.cta": "Tap to continue",
  "mobile.welcome.headline": "Your dollars, crypto and naira in one app.",
  "mobile.welcome.lead": "Open a free account in about 3 minutes.",
  "mobile.welcome.create": "Create account",
  "mobile.welcome.login": "I already have an account",
  "mobile.signup.title": "Create your account",
  "mobile.signup.email": "Email",
  "mobile.signup.phone": "Phone",
  "mobile.signup.password": "Password",
  "mobile.signup.referral": "Referral code (optional)",
  "mobile.signup.terms": "I agree to the Terms and Privacy policy",
  "mobile.signup.continue": "Continue",
  "mobile.login.title": "Welcome back",
  "mobile.login.email": "Email",
  "mobile.login.password": "Password",
  "mobile.login.totp": "Authenticator code (if enabled)",
  "mobile.login.submit": "Sign in",
  "mobile.login.create": "Create account",
  "mobile.home.greeting": "Good morning",
  "mobile.home.total": "Total balance",
  "mobile.home.add": "Add money",
  "mobile.home.cashout": "Cash out",
  "mobile.home.recent": "Recent",
  "mobile.home.seeAll": "See all",
  "mobile.home.buy": "Buy",
  "mobile.home.sell": "Sell",
  "mobile.home.send": "Send",
  "mobile.home.swap": "Swap",
  "mobile.home.giftcards": "Gift cards",
  "mobile.home.bills": "Bills",
  "mobile.home.save": "Save",
  "mobile.home.more": "More",
  "mobile.tabs.home": "Home",
  "mobile.tabs.wallets": "Wallets",
  "mobile.tabs.cards": "Cards",
  "mobile.tabs.me": "Me",
  "mobile.actions.title": "What do you want to do?",
  "mobile.actions.close": "Close",
  "mobile.wallets.title": "Wallets",
  "mobile.wallets.markets": "Markets",
  "mobile.cards.title": "Cards",
  "mobile.cards.create": "Create card",
  "mobile.me.title": "Profile",
  "mobile.kyc.title": "Verify identity",
  "mobile.kyc.lead": "Required by law. Unlocks withdrawals and higher limits.",
  "mobile.kyc.start": "Start (about 5 min)",
  "mobile.kyc.skip": "Skip for now",
  "mobile.kyc.tier1": "Tier 1 · Basic",
  "mobile.kyc.tier1.limit": "₦200k daily",
  "mobile.kyc.tier2": "Tier 2 · Verified",
  "mobile.kyc.tier2.limit": "BVN, ID, selfie · ₦5m daily",
  "mobile.kyc.tier3": "Tier 3 · Pro",
  "mobile.kyc.tier3.limit": "Proof of address · ₦50m daily",
  "mobile.offline.title": "You're offline",
  "mobile.offline.body": "Check your connection. Your money is safe.",
  "mobile.pin.createTitle": "Create a 6-digit PIN",
  "mobile.pin.createLead": "You'll use it to confirm every withdrawal, trade and transfer.",
  "mobile.biometrics.title": "Enable Face ID",
  "mobile.biometrics.lead": "Unlock the app and confirm payments faster.",
  "mobile.biometrics.enable": "Enable",
  "mobile.biometrics.skip": "Not now",
  "mobile.pinUnlock.title": "Welcome back, Ada",
  "mobile.pinUnlock.lead": "Enter your PIN",
  "mobile.pinUnlock.face": "Use Face ID",
  "mobile.pin.confirmTitle": "Confirm with PIN",
  "mobile.deposit.title": "Add money",
  "mobile.withdraw.title": "Cash out",
  "mobile.convert.title": "Convert",
  "mobile.send.title": "Send",
  "mobile.history.title": "History",
  "mobile.history.search": "Search",
  "mobile.history.empty.title": "No activity yet",
  "mobile.history.empty.body": "Trades, transfers, and bills will show up here.",
  "mobile.offline.retry": "Try again",
  "mobile.onboarding.continue": "Continue",
  "mobile.onboarding.start": "Get started",
  "mobile.onboarding.skip": "Skip",
  "mobile.buy.title": "Buy crypto",
  "mobile.buy.youPay": "You pay",
  "mobile.buy.youGet": "You get",
  "mobile.buy.review": "Review",
  "mobile.buy.rate": "Rate",
  "mobile.buy.fee": "Fee",
  "mobile.buy.feeIncluded": "Included",
  "mobile.buy.quoteExpires": "Quote expires",
  "mobile.sell.title": "Sell crypto",
  "mobile.sell.youSell": "You sell",
  "mobile.sell.youReceive": "You receive",
  "mobile.sell.payout": "Pay out to",
  "mobile.sell.cta": "Sell {amount} USDT",
  "mobile.swap.title": "Swap",
  "mobile.swap.from": "From",
  "mobile.swap.to": "To",
  "mobile.swap.cta": "Swap now",
  "mobile.send.bank.title": "Bank transfer",
  "mobile.send.bank.bank": "Bank",
  "mobile.send.bank.account": "Account number",
  "mobile.send.bank.amount": "Amount",
  "mobile.send.bank.narration": "What's it for?",
  "mobile.send.bank.save": "Save beneficiary",
  "mobile.send.bank.resolving": "Looking up account…",
  "mobile.send.bank.youSend": "You send",
  "mobile.send.bank.arrives": "Arrives",
  "mobile.send.tag.title": "Send to @tag",
  "mobile.send.tag.verified": "Verified",
  "mobile.chip.max": "Max",
  "mobile.login.forgot": "Forgot password?",
  "mobile.otp.title": "Enter the code",
  "mobile.otp.sent": "Sent by SMS to {phone}",
  "mobile.otp.resendIn": "Resend code in 0:{secs}",
  "mobile.otp.resend": "Resend code",
  "mobile.me.lead": "Identity, security, and account tools.",
  "mobile.me.dark": "Dark mode",
  "mobile.me.signOut": "Sign out",
  "mobile.me.link.personal": "Personal details",
  "mobile.me.link.personal.sub": "Name, email, phone, @tag",
  "mobile.me.link.kyc": "Verification",
  "mobile.me.link.kyc.sub": "KYC tiers and limits",
  "mobile.me.link.banks": "Bank accounts",
  "mobile.me.link.banks.sub": "Payout destinations",
  "mobile.me.link.security": "Security",
  "mobile.me.link.security.sub": "PIN, TOTP, biometrics",
  "mobile.me.link.notifs": "Notifications",
  "mobile.me.link.notifs.sub": "Deposits, logins, prices",
  "mobile.me.link.rewards": "Rewards",
  "mobile.me.link.rewards.sub": "Invite friends, earn $5 each",
  "mobile.me.link.paylinks": "Pay links",
  "mobile.me.link.paylinks.sub": "Create and share payment links",
  "mobile.me.link.savings": "Savings",
  "mobile.me.link.savings.sub": "Vaults and auto plans",
  "mobile.me.link.support": "Help and support",
  "mobile.me.link.support.sub": "Tickets & hours",
  "mobile.me.link.legal": "Legal",
  "mobile.me.link.legal.sub": "Terms, privacy, licences",
  "mobile.me.link.settings": "Settings",
  "mobile.me.link.settings.sub": "Country, app & session",
  "mobile.bills.title": "Pay bills",
  "mobile.bills.saved": "Saved",
  "mobile.bills.pay": "Pay",
  "mobile.bills.more": "More billers open from each category.",
  "mobile.bills.airtime": "Airtime",
  "mobile.bills.data": "Data",
  "mobile.bills.electricity": "Electricity",
  "mobile.bills.cable": "Cable TV",
  "mobile.bills.betting": "Betting",
  "mobile.bills.internet": "Internet",
  "mobile.giftcards.title": "Sell gift cards",
  "mobile.giftcards.search": "Search cards",
  "mobile.giftcards.from": "From ₦1,000/$",
  "mobile.giftcards.empty": "No brands match that search.",
  "mobile.giftcards.sample": "View sample trade status",
  "mobile.support.title": "Support",
  "mobile.support.today": "Today",
  "mobile.support.message": "Message",
  "mobile.support.send": "Send",
  "mobile.support.sent": "Sent",
  "mobile.support.chip.withdrawal": "Withdrawal delay",
  "mobile.support.chip.network": "Wrong network",
  "mobile.support.chip.card": "Card declined",
  "mobile.support.hours": "Hours: {hours}",
  "mobile.security.title": "Security",
  "mobile.security.faceId": "Face ID",
  "mobile.security.totp": "Two-factor (authenticator)",
  "mobile.security.hideBalances": "Hide balances on open",
  "mobile.security.changePin": "Change PIN",
  "mobile.security.changePassword": "Change password",
  "mobile.security.devices": "Devices",
  "mobile.security.active": "Active",
  "mobile.security.logout": "Log out",
  "mobile.security.loggedOut": "Logged out",
  "mobile.security.pinSet": "PIN is set",
  "mobile.security.pinUnset": "PIN not set yet",
  "mobile.pin.confirm": "Confirm your PIN",
  "mobile.pin.mismatch": "PINs don't match. Try again.",
  "mobile.kyc.badge.done": "Done",
  "mobile.kyc.badge.next": "Next",
  "mobile.kyc.badge.later": "Later",
  "mobile.kyc.pending.title": "We're checking your details",
  "mobile.kyc.pending.body": "Usually about 5 minutes. We will notify you.",
  "mobile.kyc.pending.home": "Go to home",
  "mobile.kyc.pending.chat": "Chat with support",
  "mobile.signup.ng": "Nigeria · +234",
  "mobile.signup.gh": "Ghana · +233",
  "mobile.bills.saved.mtn": "My MTN line",
  "mobile.bills.saved.meter": "Home meter",
  "mobile.send.option.tag": "To a BITAJO user",
  "mobile.send.option.tag.sub": "Free and instant with @tag",
  "mobile.send.option.bank": "To a bank account",
  "mobile.send.option.bank.sub": "Any Nigerian bank · ₦50",
  "mobile.send.option.crypto": "To a crypto wallet",
  "mobile.send.option.crypto.sub": "Network fee applies",
  "mobile.send.recent": "Recent",
  "mobile.notif.title": "Know the moment money lands",
  "mobile.notif.lead": "Get alerts for deposits, payouts, logins and price moves.",
  "mobile.notif.allow": "Allow notifications",
  "mobile.notif.later": "Maybe later",
  "mobile.forgot.title": "Reset password",
  "mobile.forgot.lead": "We'll send a code to your email.",
  "mobile.forgot.warn": "Withdrawals pause for 24 hours after a reset.",
  "mobile.forgot.send": "Send code",
  "mobile.forgot.sent": "Check your inbox for a reset code.",
  "mobile.forgot.back": "Back to sign in",
  "mobile.support.demo.agent1": "Hi Ada, how can we help?",
  "mobile.support.demo.me1": "My Amazon card trade is still pending.",
  "mobile.support.demo.agent2":
    "Trade GC-4471 is with a reviewer. You'll be paid within 10 minutes.",
  "mobile.security.device.phone": "iPhone 15",
  "mobile.security.device.phone.sub": "Lagos · this device",
  "mobile.security.device.web": "Chrome on Windows",
  "mobile.security.device.web.sub": "Lagos · yesterday",
  "mobile.kyc.step.bvn": "BVN matched",
  "mobile.kyc.step.id": "ID uploaded",
  "mobile.kyc.step.face": "Face match",
  "mobile.kyc.step.face.sub": "In review",
  "mobile.security.bio.unavailable": "Biometrics unavailable on this device",
  "mobile.security.bio.failed": "Biometrics failed",
};

export const DEFAULT_QUICK_ACTIONS: QuickAction[] = [
  { id: "buy", placement: "home", label: "Buy", iconKey: "plus", route: "/buy", order: 1, visible: true },
  { id: "sell", placement: "home", label: "Sell", iconKey: "minus", route: "/sell", order: 2, visible: true },
  { id: "send", placement: "home", label: "Send", iconKey: "send", route: "/send", order: 3, visible: true },
  { id: "swap", placement: "home", label: "Swap", iconKey: "swap", route: "/swap", order: 4, visible: true },
  { id: "giftcards", placement: "home", label: "Gift cards", iconKey: "gift", route: "/gift-cards", order: 5, visible: true },
  { id: "bills", placement: "home", label: "Bills", iconKey: "bolt", route: "/bills", order: 6, visible: true },
  { id: "save", placement: "home", label: "Save", iconKey: "piggy", route: "/savings", order: 7, visible: true },
  { id: "more", placement: "home", label: "More", iconKey: "more", route: "/more-services", order: 8, visible: true },
  { id: "qa-buy", placement: "actionsSheet", label: "Buy", iconKey: "plus", route: "/buy", order: 1, visible: true },
  { id: "qa-sell", placement: "actionsSheet", label: "Sell", iconKey: "minus", route: "/sell", order: 2, visible: true },
  { id: "qa-swap", placement: "actionsSheet", label: "Swap", iconKey: "swap", route: "/swap", order: 3, visible: true },
  { id: "qa-send", placement: "actionsSheet", label: "Send", iconKey: "send", route: "/send", order: 4, visible: true },
  { id: "qa-receive", placement: "actionsSheet", label: "Receive", iconKey: "receive", route: "/receive/USDT", order: 5, visible: true },
  { id: "qa-scan", placement: "actionsSheet", label: "Scan", iconKey: "qr", route: "/scan", order: 6, visible: true },
];

export const DEFAULT_ONBOARDING: OnboardingSlide[] = [
  {
    id: "1",
    order: 1,
    title: "Hold dollars and crypto",
    body: "One balance for USD, USDT, BTC and more — priced in naira or cedis.",
    visible: true,
  },
  {
    id: "2",
    order: 2,
    title: "Cash out in minutes",
    body: "Sell to your local bank with clear rates and fees up front.",
    visible: true,
  },
  {
    id: "3",
    order: 3,
    title: "Cards, bills and gift cards",
    body: "Spend online, pay bills, and trade gift cards from the same app.",
    visible: true,
  },
];

export const DEFAULT_CONFIG: MobileAppConfig = {
  minSupportedVersion: "1.0.0",
  latestVersion: "1.0.0",
  forceUpdateMessage: "Please update BITAJO to continue.",
  maintenanceMode: false,
  maintenanceMessage: "We're doing a quick upgrade. Try again shortly.",
  featureFlags: {
    buy: true,
    sell: true,
    swap: true,
    cards: true,
    giftcards: true,
    bills: true,
    savings: true,
    paylinks: true,
  },
  supportHours: "Mon–Sun 8:00–22:00 WAT",
  iosStoreUrl: "https://apps.apple.com/app/bitajo",
  androidStoreUrl: "https://play.google.com/store/apps/details?id=app.bitajo.mobile",
};

export const DEFAULT_BANNERS: MobileBanner[] = [
  {
    id: "home-kyc",
    placement: "mobile.home",
    title: "Finish verification",
    body: "Unlock withdrawals and higher limits in about 5 minutes.",
    route: "/kyc-intro",
    tone: "brand",
    visible: true,
    order: 1,
  },
  {
    id: "cards-fund",
    placement: "mobile.cards",
    title: "Fund your card",
    body: "Top up from USDT in seconds.",
    route: "/card-fund",
    tone: "lime",
    visible: true,
    order: 1,
  },
  {
    id: "gc-rates",
    placement: "mobile.giftcards",
    title: "Stronger gift card rates",
    body: "Amazon and Apple trades clearing in under 15 minutes.",
    route: "/gift-cards",
    tone: "brand",
    visible: true,
    order: 1,
  },
];

/** Bundled media placeholders — remote CMS urls replace these when present. */
export const DEFAULT_MEDIA: Record<string, MediaAsset> = {
  "mobile.intro.1.visual": { alt: "Hold dollars and crypto", width: 390, height: 280 },
  "mobile.intro.2.visual": { alt: "Cash out in minutes", width: 390, height: 280 },
  "mobile.intro.3.visual": { alt: "Cards, bills and gift cards", width: 390, height: 280 },
  "mobile.kyc.selfie.frame": { alt: "Selfie frame", width: 280, height: 360 },
  "mobile.kyc.id.frame": { alt: "ID frame", width: 320, height: 200 },
  "mobile.empty.history": { alt: "No transactions yet", width: 160, height: 160 },
  "logo.mark": { alt: "BITAJO", width: 72, height: 72 },
  "coin.USDT": { alt: "USDT", width: 40, height: 40 },
  "coin.BTC": { alt: "BTC", width: 40, height: 40 },
  "coin.ETH": { alt: "ETH", width: 40, height: 40 },
};

export const CONTENT_HASH = "bundled-v7";
