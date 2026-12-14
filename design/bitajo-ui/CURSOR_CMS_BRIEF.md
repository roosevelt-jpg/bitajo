# BITAJO: build brief for the Cursor agent (CMS-driven)

Paste this whole file into Cursor (or save it in the repo root as `CURSOR_CMS_BRIEF.md` and tell the agent: "Read CURSOR_CMS_BRIEF.md and follow it"). The design source is the `bitajo-ui/` prototype folder: `site.html`, `auth.html`, `app.html`, `admin.html`, `assets/bitajo.css`, `assets/bitajo.js`.

---

## 0. Your job, in one paragraph

Build BITAJO from the prototype in `bitajo-ui/`, pixel-faithful to its layout, tokens and components, with one hard rule: **no customer-facing text, link, image, price label, FAQ or SEO tag is hardcoded in a component.** Every page and every section reads from the CMS database, and every one of them can be edited, reordered, hidden, replaced or reset from the admin panel at any time. All demo images and copy in the prototype become **seeded default content** that ships with the app, stays in the media library, and can be restored with one click after an admin replaces it.

## 1. Ground rules (read before writing code)

1. **Keep the existing stack if the repo already has one.** If starting fresh, use: Next.js (App Router) + TypeScript, Tailwind (map tokens from `assets/bitajo.css`), Prisma + PostgreSQL, S3-compatible object storage (Cloudflare R2, AWS S3 or Cloudinary) for media, Zod for validation, NextAuth/Auth.js or the existing auth for staff.
2. **Design tokens first.** Port every CSS variable in `bitajo.css` (`--brand`, `--lime`, `--ink`, `--surface`, `--up`, `--down`, `--warn`, radii, fonts Manrope + Inter) into the Tailwind theme, including the dark theme values. Do not invent new colours.
3. **Components mirror the prototype classes**: `Button` (primary, lime, ghost, white, danger, success, sm, block), `Input`, `InputGroup`, `Select`, `Switch`, `Checkbox`, `Card` (default, soft, brand), `Pill` (up, down, warn, brand, lime), `Coin`, `Avatar`, `List/ListItem`, `Table` (with mobile stacked mode), `Tabs`, `Segmented`, `Modal`, `Toast`, `Kpi`, `ProgressBar`, `Timeline`, `ReceiptStub`, `VirtualCard`, `PhoneMockup`, `AppShell` (rail + topbar + mobile tab bar), `AdminShell` (dark rail).
4. **Every screen in the prototype is one route.** Section id → path:
   - `site.html#home` → `/`, `#personal` → `/personal`, `#business` → `/business`, `#rates` → `/rates`, `#card` → `/card`, `#pricing` → `/pricing`, `#about` → `/about`, `#help` → `/help`, `#contact` → `/contact`, `#legal` → `/legal/[slug]`
   - `auth.html#signup` → `/signup`, `#login` → `/login`, `#verify` → `/signup/verify`, `#create-pin`, `#profile`, `#goals`, `#kyc`, `#kyc-bvn`, `#kyc-id`, `#kyc-selfie`, `#kyc-review`, `#kyc-address`, `#welcome`, `#two-factor`, `#forgot`, `#reset` → same names under `/onboarding/*` or `/auth/*`; `#admin-login` → `/admin/login`
   - `app.html#<id>` → `/app/<id>` (e.g. `/app/send`, `/app/giftcards`, `/app/receipt/[ref]`)
   - `admin.html#<id>` → `/admin/<id>`
5. **Nothing content-like in JSX.** Allowed in code: layout, logic, validation, dynamic data from APIs (balances, rates, transactions). Not allowed: headings, paragraphs, button labels on marketing pages, image paths, FAQ items, fee tables, legal text, meta tags. Those come from the CMS.
6. **Sample numbers stay sample.** Rates, fees and limits shown on marketing pages must read from the live pricing tables (admin Rates & fees), never from CMS text, so the site can't advertise a rate the backend doesn't honour.

## 2. CMS data model (Prisma-style)

```prisma
model Page {
  id          String   @id @default(cuid())
  slug        String   @unique          // "home", "personal", "legal/terms"
  title       String                    // admin label
  template    PageTemplate             // MARKETING, LEGAL, HELP_ARTICLE, AUTH, APP
  status      PublishStatus @default(DRAFT) // DRAFT, PUBLISHED, SCHEDULED, ARCHIVED
  publishAt   DateTime?
  seo         Json     // { title, description, ogImageId, noindex, canonical }
  sections    Section[]
  revisions   PageRevision[]
  updatedById String?
  updatedAt   DateTime @updatedAt
  createdAt   DateTime @default(now())
}

model Section {
  id        String   @id @default(cuid())
  pageId    String
  page      Page     @relation(fields: [pageId], references: [id], onDelete: Cascade)
  type      String   // one of the section types in §3, e.g. "hero", "featureGrid"
  key       String   // stable key, e.g. "home.hero" (used by seed + reset)
  order     Int
  visible   Boolean  @default(true)
  data      Json     // validated by the Zod schema for `type`
  defaultData Json   // seeded original, used by "Reset to default"
  updatedAt DateTime @updatedAt
  @@unique([pageId, key])
}

model PageRevision {
  id        String   @id @default(cuid())
  pageId    String
  snapshot  Json     // full page + sections at publish time
  note      String?
  createdById String
  createdAt DateTime @default(now())
}

model MediaAsset {
  id          String   @id @default(cuid())
  key         String   @unique   // stable seed key, e.g. "home.hero.phone"
  url         String               // current file in storage
  defaultUrl  String?              // seeded original, kept forever for reset
  mime        String
  width       Int?
  height      Int?
  sizeBytes   Int
  alt         String               // required
  folder      String   @default("general") // "marketing", "cards", "coins", "giftcards", "billers", "kyc", "app", "email"
  tags        String[]
  isSeeded    Boolean  @default(false)
  usage       Json?               // cached list of pages/sections using it
  updatedById String?
  updatedAt   DateTime @updatedAt
  createdAt   DateTime @default(now())
  versions    MediaVersion[]
}

model MediaVersion {        // every replace keeps the old file
  id        String @id @default(cuid())
  assetId   String
  url       String
  createdById String
  createdAt DateTime @default(now())
}

model GlobalSetting {       // header, footer, announcement bar, contact, socials, app-store links
  key       String @id      // "nav.header", "nav.footer", "site.contact", "site.socials", "site.appLinks", "site.disclaimer", "site.announcement"
  data      Json
  defaultData Json
  updatedAt DateTime @updatedAt
}

model UiString {            // copy inside the logged-in app, auth and KYC flows
  key       String @id      // "app.home.kycBanner", "auth.signup.title", "kyc.bvn.helper"
  value     String
  defaultValue String
  description String?       // where it appears, for editors
  updatedAt DateTime @updatedAt
}

// Content collections (each: id, order, visible, data fields, imageId -> MediaAsset, defaultData)
model Faq          { id String @id @default(cuid()) category String  question String answer String order Int visible Boolean @default(true) showOnHome Boolean @default(false) }
model HelpArticle  { id String @id @default(cuid()) slug String @unique category String title String body Json /* rich text */ order Int status PublishStatus }
model HelpCategory { id String @id @default(cuid()) slug String @unique title String subtitle String iconKey String order Int }
model LegalDoc     { id String @id @default(cuid()) slug String @unique title String body Json version String effectiveAt DateTime status PublishStatus }
model GiftCardBrand{ id String @id @default(cuid()) name String colour String logoId String? countries Json types Json active Boolean order Int }
model Biller       { id String @id @default(cuid()) category String name String colour String logoId String? active Boolean order Int }
model AssetDisplay { symbol String @id name String colour String glyph String iconId String? networks Json order Int visible Boolean }
model Banner       { id String @id @default(cuid()) placement String /* "app.home", "site.top" */ title String body String ctaLabel String? ctaHref String? imageId String? startsAt DateTime? endsAt DateTime? audience String? active Boolean }
model EmailTemplate{ key String @id subject String body Json defaultBody Json }
```

Enums: `PublishStatus { DRAFT PUBLISHED SCHEDULED ARCHIVED }`, `PageTemplate { MARKETING LEGAL HELP_ARTICLE AUTH APP }`.

All images in any `data` JSON are stored as `{ "imageId": "<MediaAsset.id>" }`, never as raw URLs.

## 3. Section types (Zod schema per type)

Every section type gets: a Zod schema, a React renderer, an admin form (auto-generated from the schema is fine), and seed data copied verbatim from the prototype. Common fields on all types: `anchorId?`, `background` (`white | surface | brand | lime | ink`), `paddingSize` (`sm | md | lg`).

| type | fields | used on |
|---|---|---|
| `hero` | badge, headline, lead, primaryCta {label, href}, secondaryCta, trustPoints[] {iconKey, text}, media: `phoneMockup` \| `image` (imageId), floatingCards[] {title, subtitle, iconKey} | home, card, about, business |
| `rateTicker` | assets[] (symbols), source = live pricing (no manual numbers) | home |
| `rateCalculator` | heading, body, fromAssets[], toCurrencies[], defaultAmount, ctaLabel, ctaHref, highlightRows[] {symbol, label, sublabel} | home, rates |
| `featureGrid` | heading, linkLabel, linkHref, items[] {iconKey, title, body, style: brand\|lime\|ink\|plain, imageId?} | home, personal, business |
| `steps` | heading, items[] {title, body}, ctaLabel, ctaHref | home |
| `spotlight` (text + visual) | eyebrowPill, heading, body, ctas[], visual: `virtualCards` \| `image` \| `usdAccountCard` \| `assetList`, imageId, reverse | home card band, personal rows, card page |
| `iconCards` | heading, body, items[] {iconKey, title, body} | security, about values |
| `codeSample` | pill, heading, body, ctas[], language, code | home business band, business |
| `faqList` | heading, body, source: `home` \| category, limit | home, help |
| `ctaBand` | heading, body, showStoreButtons, primaryCta | global footer CTA |
| `pageHeader` | heading, body, showSearch, ctaLabel, ctaHref | personal, rates, pricing, help, contact, legal |
| `priceTable` | heading, rows[] {service, fee, notes} (fee text may reference live pricing keys like `{fee.ngnWithdrawal}`) | pricing, card |
| `tierCards` | items[] {title, subtitle, limitKey} (limits read from admin Settings) | pricing |
| `ratesTable` | assets[], columns, ctaLabel (prices live) | rates |
| `helpCategories` | pulls HelpCategory | help |
| `contactForm` | heading, topics[], successMessage, channels[] {iconKey, title, body} | contact |
| `legalTabs` | pulls LegalDoc list | legal |
| `richText` | body (rich text JSON) | anywhere |
| `imageBlock` | imageId, caption, width | anywhere |

Icons are referenced by `iconKey` from the fixed icon set in `bitajo.js` (`home, wallet, send, receive, swap, card, gift, bolt, piggy, link, shield, lock, key, ...`). The admin picks icons from a visual picker.

## 4. Media library and demo images (must-follow)

1. **Export every visual from the prototype as a real file** and save it under `prisma/seed/media/`:
   - logo mark (SVG, from the `#logo` symbol), wordmark light and dark
   - hero phone mockup (render the `.phone` block to PNG/WebP at 2x, plus an SVG version where possible)
   - floating proof cards, virtual card designs (cobalt, ink, lime), USD account card
   - coin icons (BTC, ETH, USDT, USDC, SOL, BNB, TRX, NGN, USD) as SVG
   - gift card brand tiles (Amazon, Apple, Steam, Google Play, Razer Gold, Sephora, eBay, Vanilla Visa): use plain coloured placeholder tiles as in the prototype; real brand logos need permission, so flag them as "replace with licensed logo"
   - biller tiles (MTN, Airtel, Glo, 9mobile, IKEDC, DStv, …) same rule
   - KYC illustrations (ID doc placeholder, selfie frame), empty states, success stamp, auth side panel visual
   - Open Graph image per page (1200×630)
2. **Seed each file into storage and create a `MediaAsset`** with a stable `key` (`home.hero.phone`, `card.hero.visual`, `coin.btc`, `giftcard.amazon`, …), `isSeeded = true`, and `defaultUrl = url`.
3. **Replace, never overwrite.** When admin uploads a replacement: upload new file, push the old URL into `MediaVersion`, set `url` to the new file. `defaultUrl` never changes.
4. **"Reset to default"** button on every asset restores `url = defaultUrl`. **"Restore version"** picks any `MediaVersion`.
5. **Deleting a seeded asset is blocked**; admin can only replace or reset it. Deleting any asset that is in use shows where it's used and requires choosing a replacement.
6. On upload: max 10 MB, accept JPG/PNG/WebP/SVG (sanitise SVG), generate WebP + responsive sizes, store width/height, require alt text.
7. Components render media through one `<CmsImage assetKey|assetId>` component using `next/image` with the stored dimensions. Never import images from `/public` in components except the seed script.

### Card designs (virtual card art)
The realistic virtual card is one component (`VirtualCard`) driven by a `CardDesign` collection, so admin can change card art at any time: `CardDesign { key, name, finish: gradient | metal | image, backgroundImageId?, gradient?, textColor, chipStyle, showWatermark, default, active, order }`. Seed the five prototype finishes (Aurora, Cobalt, Metal, Lime, Pearl). Card number, expiry and CVV come from the card issuer API only, shown on the flipped side after biometric or PIN check, and are never stored in the CMS.

## 5. Seed script

`prisma/seed.ts` must be **idempotent** (safe to re-run):

- Upsert every `Page` from the prototype with its sections in prototype order, `data = defaultData =` the exact prototype copy.
- Upsert `GlobalSetting` for header nav (Personal, Business, Rates, Card, Pricing, Help, Log in, Get started), footer columns, disclaimer, contact, app-store links, social links.
- Upsert `UiString` for every string in `auth.html` and `app.html` (titles, helper text, banners, empty states, button labels, KYC instructions).
- Upsert `Faq`, `HelpCategory`, `LegalDoc` (outline text), `GiftCardBrand`, `Biller`, `AssetDisplay`, `EmailTemplate` (welcome, verify email, KYC approved/rejected, withdrawal complete, login alert).
- Upload and register all media from §4.
- Re-running seed **must not overwrite admin edits**: only insert missing rows and refresh `defaultData` / `defaultUrl` / `defaultValue`. Provide `pnpm seed:reset-content` as a separate, explicit command that restores everything to defaults.

## 6. Admin CMS screens (add a "Website content" group to the admin rail)

Prototype references: `admin.html#content-pages`, `#content-editor`, `#media`, `#content-globals`.

1. **Pages** (`/admin/content/pages`): list of pages with status (Draft/Published/Scheduled), last edited by, updated at, View live, Edit, Duplicate. Create page from template.
2. **Page editor** (`/admin/content/pages/[id]`):
   - Left: ordered section list with drag-to-reorder, show/hide toggle, duplicate, delete, "Add section" picker of section types.
   - Middle: form for the selected section, generated from its Zod schema; image fields open the media picker; rich text uses a simple editor (Tiptap).
   - Right / toggle: live preview iframe of the draft (`/preview/[slug]?token=…`) with desktop / tablet / phone widths.
   - Top bar: Save draft, Preview, Publish now, Schedule, Revisions (diff + restore), Reset section to default, SEO tab (title, description, OG image, noindex).
3. **Media library** (`/admin/content/media`): grid + list, folders, search by name/tag/key, filter "Seeded / Uploaded / Unused", upload (drag and drop, multi-file), asset drawer with preview, alt text, tags, usage list, Replace, Reset to default, Version history, Copy URL.
4. **Navigation and globals** (`/admin/content/globals`): header links, footer columns, announcement bar, contact details, socials, app-store links, footer disclaimer.
5. **Collections**: FAQs, Help articles and categories, Legal documents (versioned with effective date), Gift card brands, Billers, Asset display (names, colours, icons, networks), Banners (placement, audience, schedule), Email templates (with test send).
6. **App copy** (`/admin/content/ui-strings`): searchable key/value table grouped by screen (Auth, KYC, Home, Send, Cards…), each with description, current value, default, reset.

Permissions (add to the existing role matrix): new role **Content editor** = edit drafts + media; **Publisher** = publish/schedule; only Super admin can delete pages or edit legal docs. Every CMS action writes to the audit log (who, what, before/after).

## 7. Rendering and caching

- Marketing pages: server components that load `Page` + visible `Section`s by `slug` and `status = PUBLISHED` and map `type → component` via a registry (`sectionRegistry.ts`). Unknown type = render nothing and log a warning.
- Use ISR/tag caching: tag each page `page:<slug>`, globals `globals`, media `media:<id>`. On publish/replace call `revalidateTag` so changes are live within seconds without a deploy.
- Scheduled publish: a cron (Vercel cron or a worker) every minute publishes `SCHEDULED` pages whose `publishAt` has passed.
- Preview mode shows drafts to logged-in staff only.
- `generateMetadata` reads SEO from the page; sitemap.xml and robots.txt are generated from published pages.
- App and auth screens read `UiString` through a cached `t("key")` helper with fallback to `defaultValue`, so a missing edit never breaks the UI.

## 8. Live data that is NOT CMS text

These come from backend services and admin operations screens, never from CMS copy: crypto and FX rates, fees, tier limits, gift card rates, user balances, transactions, card data, KYC status. CMS sections that show them (`rateTicker`, `rateCalculator`, `ratesTable`, `priceTable` tokens, `tierCards`) only control the labels, which assets to show and the order.

## 9. Acceptance checklist

- [ ] `grep` for hardcoded marketing copy in `app/(site)` components returns nothing except fallbacks.
- [ ] Every page from the prototype exists, renders from seed, and visually matches the prototype at 1440px, 768px and 390px, in light and dark.
- [ ] Admin can edit any text, reorder/hide any section, swap any image, and see it live after Publish without redeploying.
- [ ] Every seeded image can be replaced, restored to an earlier version and reset to default; seeded assets can't be deleted.
- [ ] Re-running the seed doesn't overwrite admin changes; `seed:reset-content` does.
- [ ] Drafts, preview, scheduled publish and revision restore work.
- [ ] Content editor role cannot publish; publisher can; all actions appear in the audit log.
- [ ] Images have alt text, responsive sizes and WebP; Lighthouse performance ≥ 90 on the home page.
- [ ] Legal and FAQ text is marked as placeholder until counsel replaces it.

## 10. Order of work

1. Tokens, fonts and base components from `bitajo.css`.
2. Prisma schema from §2, migrations, storage adapter, `CmsImage`.
3. Section registry + renderers for every type in §3.
4. Seed script with all pages, globals, collections, UI strings and media.
5. Public marketing routes reading from CMS, with ISR + revalidation.
6. Admin CMS: Pages list, Page editor with preview, Media library, Globals, Collections, UI strings.
7. Drafts, revisions, schedule, roles, audit log.
8. Auth/onboarding/KYC and app screens using `t()` for copy and real APIs for data.
9. Remaining admin operations screens from `admin.html`.
10. QA against §9.
