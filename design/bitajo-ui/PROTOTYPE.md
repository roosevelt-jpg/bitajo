bitajo

# BITAJO product design, every screen.

A clickable prototype of the marketing site, sign up and KYC, the customer app and the admin back office. 60+ screens on one design system, ready to rebuild in Cursor.

[Marketing site](site.html#home) [Sign up flow](auth.html#signup) [User dashboard](app.html#home) [Admin panel](admin.html#overview)

## Marketing site

[**Home** Hero, calculator, features, CTA](site.html#home) [**Personal** All consumer features](site.html#personal) [**Business / API** Payouts, wallets, cards](site.html#business) [**Rates** Live table and converter](site.html#rates) [**USD card** Card product and fees](site.html#card) [**Pricing** Fees and tier limits](site.html#pricing) [**About** Mission and values](site.html#about) [**Help centre** Search, topics, FAQ](site.html#help) [**Contact** Form and channels](site.html#contact) [**Legal** Terms, privacy, AML, risk](site.html#legal)

## Sign up, onboarding and KYC

[**Sign up** Email or phone, referral](auth.html#signup) [**Verify email** 6-digit code](auth.html#verify) [**Create PIN** Transaction PIN](auth.html#create-pin) [**Profile** Name, DOB, @tag](auth.html#profile) [**Goals** Personalise home](auth.html#goals) [**KYC tiers** Overview](auth.html#kyc) [**BVN / NIN** Step 1](auth.html#kyc-bvn) [**ID upload** Step 2](auth.html#kyc-id) [**Selfie** Step 3, liveness](auth.html#kyc-selfie) [**In review** Pending state](auth.html#kyc-review) [**Proof of address** Tier 3](auth.html#kyc-address) [**Welcome** First actions](auth.html#welcome) [**Log in** Plus social sign-in](auth.html#login) [**Two-step login** Authenticator code](auth.html#two-factor) [**Forgot / reset** Password recovery](auth.html#forgot) [**Admin sign in** Staff only](auth.html#admin-login)

## User dashboard

[**Home** Balance, chart, activity](app.html#home) [**Wallets** All balances](app.html#wallets) [**Asset detail** Chart, market, alerts](app.html#asset-btc) [**Buy** Live quote](app.html#buy) [**Sell / cash out** To naira or bank](app.html#sell) [**Swap** Crypto to crypto](app.html#swap) [**Send** @tag, bank, address](app.html#send) [**Add money** QR, naira account, USD](app.html#receive) [**USD account** ACH / wire details](app.html#usd-account) [**Virtual cards** Fund, freeze, controls](app.html#cards) [**Gift cards** Sell for naira](app.html#giftcards) [**Bills and airtime** 6 categories](app.html#bills) [**Savings** Flex and locked vaults](app.html#savings) [**Pay links** Get paid by link](app.html#paylinks) [**Transactions** Filter and search](app.html#transactions) [**Receipt** Ticket-stub detail](app.html#receipt) [**Rewards** Referrals](app.html#referrals) [**Notifications** Activity feed](app.html#notifications) [**Settings** Profile, security, banks](app.html#account-settings) [**Support** Chat and tickets](app.html#support)

## Admin panel

[**Overview** KPIs, volume, queues](admin.html#overview) [**Users** Search and filter](admin.html#users) [**User profile** Balances, freeze, adjust](admin.html#user-detail) [**KYC queue** Pending reviews](admin.html#kyc) [**KYC review** Docs and checks](admin.html#kyc-review) [**Transactions** All products](admin.html#transactions) [**Withdrawal approvals** Held payouts](admin.html#withdrawals) [**Gift card trades** Review and pay](admin.html#giftcard-trades) [**Rates and fees** Spread engine](admin.html#rates) [**Treasury** Hot and cold wallets](admin.html#treasury) [**Cards** Issued cards](admin.html#cards-admin) [**Bills providers** Routing](admin.html#bills-admin) [**Compliance** AML alerts and rules](admin.html#compliance) [**Support tickets** Inbox and replies](admin.html#tickets) [**Promotions** Referrals, codes, broadcast](admin.html#promotions) [**Reports** Exports](admin.html#reports) [**Staff and roles** Permission matrix](admin.html#staff) [**Audit log** Staff actions](admin.html#audit) [**CMS pages** All editable pages](admin.html#content-pages) [**Page editor** Sections, preview, publish](admin.html#content-editor) [**Media library** Replace, versions, reset](admin.html#media) [**Navigation and globals** Header, footer, banner](admin.html#content-globals) [**Platform settings** Switches, limits](admin.html#admin-settings)

## Brand

Cobalt #2433ff\
Primary

Lime #d6ff3c\
Accent, success stamp

Ink #0b0d17\
Text, dark bands

Surface #f4f5fb

Up #0b8a4c

Down #d92d46

Manrope 800

Inter 400 to 700 for text, numbers use tabular figures.

Completed Pending Failed

## Assumptions

- BITAJO is a consumer crypto and USD wallet for Nigeria first, with Ghana and Kenya payouts, plus a business API.
- Features follow your two references: crypto buy, sell and swap; USD account; virtual dollar card; gift cards; bills; savings; pay links; @tag transfers; referrals.
- KYC is tiered (BVN or NIN, ID and selfie, then proof of address) with naira limits per tier.
- Brand, logo and copy are original. Cobalt and lime keep clear of both references' looks.
- All rates, fees, limits, names and figures are sample data. Replace them before launch, and don't publish performance claims you can't back.
- Legal pages are outlines only, for your counsel to fill.

### Handing this to Cursor

- `assets/bitajo.css` holds the tokens and every component (buttons, inputs, cards, tables, tabs, modals, shell). Map the variables to your Tailwind theme or CSS modules.
- Each `<section class="screen" id="…">` is one route. The id is the suggested path, such as `/app/send` or `/admin/kyc-review`.
- Give Cursor `CURSOR_CMS_BRIEF.md` (in the download): it makes every page, section and image editable from the admin panel, with the demo content seeded as restorable defaults.
- `assets/bitajo.js` only fakes behaviour (routing, modals, quotes). Replace it with real API calls.