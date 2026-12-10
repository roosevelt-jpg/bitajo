const STRINGS: Record<string, { value: string; description?: string }> = {
  "auth.login.title": { value: "Welcome back", description: "Login heading" },
  "auth.login.lead": { value: "Log in to your BITAJO account." },
  "auth.login.submit": { value: "Log in" },
  "auth.login.forgot": { value: "Forgot?" },
  "auth.login.new": { value: "New to BITAJO?" },
  "auth.login.create": { value: "Create an account" },
  "auth.signup.title": { value: "Create your account" },
  "auth.signup.lead": { value: "Free to open. No monthly fees." },
  "auth.signup.submit": { value: "Create account" },
  "auth.signup.haveAccount": { value: "Already have an account?" },
  "auth.signup.login": { value: "Log in" },
  "auth.side.headline": { value: "Your dollar, crypto and cedis/naira in one app." },
  "auth.side.body": {
    value: "Get paid globally, convert at clear rates, and cash out to local banks in minutes.",
  },
  "auth.help": { value: "Help" },
  "auth.country.title": { value: "Where do you live?" },
  "auth.country.lead": {
    value: "Launch markets only. Your country locks KYC, phone prefix, and home currency.",
  },
  "auth.verify.title": { value: "Check your email" },
  "auth.verify.lead": { value: "Enter the 6-digit code we sent you." },
  "auth.verify.submit": { value: "Verify" },
  "auth.verify.resend": { value: "Didn't get it? Resend" },
  "auth.pin.title": { value: "Create a transaction PIN" },
  "auth.pin.lead": {
    value: "You'll use it to confirm every withdrawal, trade and transfer.",
  },
  "auth.pin.submit": { value: "Set PIN" },
  "auth.profile.title": { value: "Tell us about you" },
  "auth.profile.lead": { value: "Use your name exactly as it appears on your ID." },
  "auth.profile.submit": { value: "Continue" },
  "auth.goals.title": { value: "What will you use BITAJO for?" },
  "auth.goals.lead": { value: "Pick all that apply. We'll set up your home screen." },
  "auth.goals.submit": { value: "Continue" },
  "auth.welcome.title": { value: "You're all set" },
  "auth.welcome.lead": {
    value:
      "Fund your wallet to make your first trade. Invite a friend and you both earn $5 after their first trade.",
  },
  "auth.welcome.cta": { value: "Go to dashboard" },
  "auth.forgot.title": { value: "Reset your password" },
  "auth.forgot.lead": { value: "We'll email you a code to set a new one." },
  "auth.forgot.submit": { value: "Send code" },
  "auth.security.title": { value: "Secure your account" },
  "auth.security.lead": {
    value: "Set a transaction PIN and turn on authenticator MFA.",
  },
  "kyc.overview.title": { value: "Verify your identity" },
  "kyc.overview.lead": {
    value: "Required by law. It unlocks withdrawals and higher limits.",
  },
  "kyc.overview.start": { value: "Start verification" },
  "kyc.overview.skip": { value: "Skip for now" },
  "app.search.placeholder": { value: "Search assets, transactions, people" },
  "app.home.total": { value: "Total balance" },
  "app.home.add": { value: "Add money" },
  "app.home.cashout": { value: "Cash out" },
  "app.home.send": { value: "Send" },
  "app.home.assets": { value: "Your assets" },
  "app.home.rates": { value: "Today's rates" },
  "app.home.invite": { value: "Invite friends, earn $5 each" },
  "app.home.inviteBody": {
    value: "They get $5 too after their first trade of $50 or more.",
  },
  "app.home.kycBanner": {
    value: "Verification unlocks withdrawals and higher limits.",
  },
  "mobile.splash.cta": { value: "Tap to continue" },
  "mobile.welcome.headline": { value: "Your dollars, crypto and naira in one app." },
  "mobile.welcome.lead": { value: "Open a free account in about 3 minutes." },
  "mobile.welcome.create": { value: "Create account" },
  "mobile.welcome.login": { value: "I already have an account" },
  "mobile.signup.title": { value: "Create your account" },
  "mobile.signup.email": { value: "Email" },
  "mobile.signup.phone": { value: "Phone" },
  "mobile.signup.password": { value: "Password" },
  "mobile.signup.referral": { value: "Referral code (optional)" },
  "mobile.signup.terms": { value: "I agree to the Terms and Privacy policy" },
  "mobile.signup.continue": { value: "Continue" },
  "mobile.login.title": { value: "Welcome back" },
  "mobile.login.email": { value: "Email" },
  "mobile.login.password": { value: "Password" },
  "mobile.login.totp": { value: "Authenticator code (if enabled)" },
  "mobile.login.submit": { value: "Sign in" },
  "mobile.login.create": { value: "Create account" },
  "mobile.home.greeting": { value: "Good morning" },
  "mobile.home.total": { value: "Total balance" },
  "mobile.home.add": { value: "Add money" },
  "mobile.home.cashout": { value: "Cash out" },
  "mobile.home.recent": { value: "Recent" },
  "mobile.home.seeAll": { value: "See all" },
  "mobile.home.buy": { value: "Buy" },
  "mobile.home.sell": { value: "Sell" },
  "mobile.home.send": { value: "Send" },
  "mobile.home.swap": { value: "Swap" },
  "mobile.home.giftcards": { value: "Gift cards" },
  "mobile.home.bills": { value: "Bills" },
  "mobile.home.save": { value: "Save" },
  "mobile.home.more": { value: "More" },
  "mobile.tabs.home": { value: "Home" },
  "mobile.tabs.wallets": { value: "Wallets" },
  "mobile.tabs.cards": { value: "Cards" },
  "mobile.tabs.me": { value: "Me" },
  "mobile.actions.title": { value: "What do you want to do?" },
  "mobile.actions.close": { value: "Close" },
  "mobile.wallets.title": { value: "Wallets" },
  "mobile.wallets.markets": { value: "Markets" },
  "mobile.cards.title": { value: "Cards" },
  "mobile.cards.create": { value: "Create card" },
  "mobile.me.title": { value: "Profile" },
  "mobile.kyc.title": { value: "Verify identity" },
  "mobile.kyc.lead": { value: "Required by law. Unlocks withdrawals and higher limits." },
  "mobile.kyc.start": { value: "Start (about 5 min)" },
  "mobile.kyc.skip": { value: "Skip for now" },
  "mobile.kyc.tier1": { value: "Tier 1 · Basic" },
  "mobile.kyc.tier1.limit": { value: "₦200k daily" },
  "mobile.kyc.tier2": { value: "Tier 2 · Verified" },
  "mobile.kyc.tier2.limit": { value: "BVN, ID, selfie · ₦5m daily" },
  "mobile.kyc.tier3": { value: "Tier 3 · Pro" },
  "mobile.kyc.tier3.limit": { value: "Proof of address · ₦50m daily" },
  "mobile.offline.title": { value: "You're offline" },
  "mobile.offline.body": { value: "Check your connection. Your money is safe." },
  "mobile.pin.createTitle": { value: "Create a 6-digit PIN" },
  "mobile.pin.createLead": { value: "You'll use it to confirm every withdrawal, trade and transfer." },
  "mobile.biometrics.title": { value: "Enable Face ID" },
  "mobile.biometrics.lead": { value: "Unlock the app and confirm payments faster." },
  "mobile.biometrics.enable": { value: "Enable" },
  "mobile.biometrics.skip": { value: "Not now" },
  "mobile.pinUnlock.title": { value: "Welcome back, Ada" },
  "mobile.pinUnlock.lead": { value: "Enter your PIN" },
  "mobile.pinUnlock.face": { value: "Use Face ID" },
  "mobile.pin.confirmTitle": { value: "Confirm with PIN" },
  "mobile.deposit.title": { value: "Add money" },
  "mobile.withdraw.title": { value: "Cash out" },
  "mobile.convert.title": { value: "Convert" },
  "mobile.send.title": { value: "Send" },
  "mobile.history.title": { value: "History" },
  "mobile.history.search": { value: "Search" },
  "mobile.history.empty.title": { value: "No activity yet" },
  "mobile.history.empty.body": {
    value: "Trades, transfers, and bills will show up here.",
  },
  "mobile.offline.retry": { value: "Try again" },
  "mobile.onboarding.continue": { value: "Continue" },
  "mobile.onboarding.start": { value: "Get started" },
  "mobile.onboarding.skip": { value: "Skip" },
  "mobile.buy.title": { value: "Buy crypto" },
  "mobile.buy.youPay": { value: "You pay" },
  "mobile.buy.youGet": { value: "You get" },
  "mobile.buy.review": { value: "Review" },
  "mobile.buy.rate": { value: "Rate" },
  "mobile.buy.fee": { value: "Fee" },
  "mobile.buy.feeIncluded": { value: "Included" },
  "mobile.buy.quoteExpires": { value: "Quote expires" },
  "mobile.sell.title": { value: "Sell crypto" },
  "mobile.sell.youSell": { value: "You sell" },
  "mobile.sell.youReceive": { value: "You receive" },
  "mobile.sell.payout": { value: "Pay out to" },
  "mobile.sell.cta": { value: "Sell {amount} USDT" },
  "mobile.swap.title": { value: "Swap" },
  "mobile.swap.from": { value: "From" },
  "mobile.swap.to": { value: "To" },
  "mobile.swap.cta": { value: "Swap now" },
  "mobile.send.bank.title": { value: "Bank transfer" },
  "mobile.send.bank.bank": { value: "Bank" },
  "mobile.send.bank.account": { value: "Account number" },
  "mobile.send.bank.amount": { value: "Amount" },
  "mobile.send.bank.narration": { value: "What's it for?" },
  "mobile.send.bank.save": { value: "Save beneficiary" },
  "mobile.send.bank.resolving": { value: "Looking up account…" },
  "mobile.send.bank.youSend": { value: "You send" },
  "mobile.send.bank.arrives": { value: "Arrives" },
  "mobile.send.tag.title": { value: "Send to @tag" },
  "mobile.send.tag.verified": { value: "Verified" },
  "mobile.chip.max": { value: "Max" },
};

declare global {
  // eslint-disable-next-line no-var
  var __BITAJO_UI_STRINGS__: Record<string, string> | undefined;
}

function activeOverrides(): Record<string, string> {
  return globalThis.__BITAJO_UI_STRINGS__ ?? {};
}

/** Inject overrides for SSR + client hydrate (called from root layout). */
export function setUiStringOverrides(overrides: Record<string, string>) {
  globalThis.__BITAJO_UI_STRINGS__ = overrides;
}

/** CMS UiString helper — falls back to defaultValue. */
export function t(key: string, fallback?: string): string {
  const override = activeOverrides()[key];
  if (override != null && override !== "") return override;
  return STRINGS[key]?.value ?? fallback ?? key;
}

export function listUiStrings(overrides = activeOverrides()) {
  return Object.entries(STRINGS).map(([key, meta]) => ({
    key,
    value: overrides[key] ?? meta.value,
    defaultValue: meta.value,
    description: meta.description,
    overridden: Boolean(overrides[key] && overrides[key] !== meta.value),
  }));
}

export function getUiStringDefaults(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, meta] of Object.entries(STRINGS)) out[key] = meta.value;
  return out;
}
