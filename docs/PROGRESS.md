# SAYYARAQR Code — Build Progress

Brand: **SAYYARAQR Code** (ar: سيارة كيو آر). Default locale `ar`, secondary `en`.
Database: **live in Supabase**, schema mirrored at `supabase/migrations/0001_init.sql`.

## Status

- [x] 0. Repo init, docs scaffold, design reference saved
- [x] 1. Project base — Next.js 16.5.3, React 19.3, Tailwind 4, next-intl, Zod env, Supabase clients, helpers + 15 unit tests, worker, Docker, CI
- [x] 2. Design system — tokens from the reference art, components, RTL throughout
- [x] 3. Homepage — all 13 sections, order driven by `page_sections`
- [x] 4. Shop — list with URL filter, product pages, cart, one-page checkout, order + tracking
- [x] 5. Other pages — demo, how-it-works, FAQ, about, contact, bulk, partners, blog, 5 legal templates, 404/error
- [x] 6. Finish — metadata, hreflang, sitemap, robots, structured data, Playwright 30/30, Lighthouse

## How to run

```bash
pnpm dev          # http://localhost:3000
pnpm dev:worker   # outbox relay, mock providers
docker compose up # Valkey, for queues later
pnpm check        # typecheck + lint + unit tests
pnpm e2e          # Playwright, desktop and mobile
```

Development-only page: `/ar/dev/outbox` shows every queued and processed event.

## Verified end to end

Order **SC-10001** placed through the real UI on 2026-12-26 against the live
database: 49.00 tag + 15.00 Riyadh shipping + 10.00 COD = **74.00 SAR**, VAT
9.65 extracted at 15%. `order_items` written, `outbox_events` row created and
processed by the worker, Arabic WhatsApp confirmation sent via the mock provider.

## Lighthouse (mobile, production build)

| Page | Perf | A11y | Best practices | SEO |
|---|---|---|---|---|
| `/ar` | 83 | **100** | **100** | 92 |
| `/ar/privacy` | 87 | **100** | **100** | 92 |
| `/en` | 81 | **100** | **100** | 92 |

CLS 0 and TBT 40–50 ms everywhere. Desktop `/ar` scores **100** on performance.
Mobile performance is capped by Lighthouse's 4× CPU throttle: LCP is ~3.7 s of
which ~3.3 s is simulated render delay, against 0.4 s first paint unthrottled.
SEO is 92 because `SITE_URL` is still `localhost`; it reaches 100 once the real
domain is set.

## Decisions taken without asking

| # | Decision | Why |
|---|---|---|
| 1 | Brand is **SAYYARAQR Code**; the `QRCarTag` wordmark in the reference is layout guidance only | User answered "SAYYARAQR code" |
| 2 | Product shots are drawn (SVG), not photographed | No product photos exist yet; the layout takes real photos unchanged |
| 3 | Hero is one purpose-drawn SVG car scene | CSS boxes read as furniture, not a vehicle |
| 4 | `adminClient()` is untyped | It reaches tables the public types do not model and writes through SQL functions; each query states its own shape |
| 5 | Gold is never text on white | It fails contrast at 1.45:1; the logo's QR uses a gold underline instead |
| 9 | Ground is cool blue, not cream; gold is action only | The page read as "too white"; blue bands now separate sections and gold stays an accent |
| 10 | Revealed content is visible without JavaScript | The hiding class is applied only after the script arms it, so a failed script never blanks the page |
| 11 | Cart badge comes from `/api/cart-count` | Reading the cart in the layout made every page dynamic and added ~500ms to the first byte |
| 12 | Dashboard preview section removed | Asked for; it showed sample figures no real account backed |
| 6 | Catalogue reads fall back to seed rows | The design stays reviewable if the database is unreachable; the database always wins when it answers |
| 7 | Legal pages ship as drafts with visible `[placeholders]` | Nobody should publish placeholder legal text by accident |
| 8 | Language switch is a plain `<a>`, not next-intl's `Link` | On a dynamic route the helper resolves to the route pattern and sent people to the wrong page |

## Left to do

1. **Run `supabase/migrations/0002_faqs.sql`** in the Supabase SQL editor to seed
   eight FAQs. Until then the FAQ sections render from the seed fallback.
2. **Fill in `site_settings`**: `brand.cr_number`, `brand.vat_number`, and the
   `support` phone, WhatsApp and email. The footer and contact page hide these
   fields while they are null.
3. **Have a lawyer replace every highlighted placeholder** on `/privacy`,
   `/terms`, `/returns`, `/shipping` and `/complaints`.
4. **Set `SITE_URL`** to the real domain so canonicals, hreflang and the sitemap
   point at production.
5. **Replace the mock providers** in `src/worker/providers/` when WhatsApp, SMS,
   email and courier contracts are in place. The interfaces in `types.ts` do not
   change.
6. **Choose a payment gateway.** `payment_methods` in `site_settings` has only
   `cod: true`; no payment SDK is installed.
7. **Product photography** to replace `TagSticker` in the cards and gallery.

---

# Admin dashboard

Built against the live schema in `supabase/migrations/0001_init.sql`. No schema
changes; everything goes through the functions that are already there.

## Decisions taken without asking

- **`docs/ARCHITECTURE.md` did not exist.** The role table it was supposed to
  hold is written there now, derived from the `staff_role` enum in the schema
  (`super_admin`, `operations`, `support`, `content`, `finance`).
- **Admin is Arabic-first, like the site.** `/ar/admin` and `/en/admin`, RTL by
  default, same language switch.
- **Performance seeding is a script, not a run.** The only Supabase project
  configured here is the live one, with a real order in it, so
  `pnpm db:seed-perf` exists but was never pointed at it.
- **MFA** is enforced unless `APP_ENV=development`, as asked.

## Steps

- [ ] 1. Staff login and access
- [ ] 2. Shell
- [ ] 3. QR tags and printing
- [ ] 4. Orders
- [ ] 5. Shop control
- [ ] 6. People and support
- [ ] 7. Content
- [ ] 8. Overview, reports, system
- [ ] 9. Finish

---

# Customer portal and scan page

One repo, one deploy. See `CLAUDE.md` and `docs/ARCHITECTURE.md` for the
layout decision and why the parts are not separate repos.

## What was built

**Portal** — `src/app/[locale]/(account)`, login required on every page
through one guard in the route group's layout.

- Phone + one-time code, no password. Three rate limits (1/min and 5/hour per
  number, 20/hour per IP) plus Turnstile.
- Consent on first sign-in, written to `consents` as `privacy_policy`,
  `terms` and optionally `marketing`, each its own withdrawable row.
- Guest cart and earlier guest orders with the same verified phone join the
  account on sign-in.
- Activation in three screens, scan history, per-tag settings (what strangers
  may do, quiet hours, status message), pause and lost.
- Alert inbox with a live thread, quick replies, block and report.
- Orders, profile, data export request, account deletion.
- Emergency contacts with opt-in and opt-out; "where I parked" stored only on
  the device.

**Scan page** — `src/app/t/[code]`, no login, its own light layout.

- All six states from `get_public_tag`.
- Send, then Sent → Delivered → the owner's reply, live.
- Emergency behind a second tap, with 997 and 911 shown first.

**Worker** — WhatsApp with an SMS fallback after 60 seconds, every send
claimed through the unique `dedupe_key` before the provider is called, so a
retry cannot buzz someone twice. Emergency fans out on both channels at once.

## Decisions taken without asking

- **The proxy no longer matches `/t`.** It was rewriting `/t/CODE` to
  `/ar/t/CODE`, which would have broken every sticker already printed. Found
  by testing the URL, not by reading the config.
- **`isInternalPath` moved to its own module.** It was inside the
  `server-only` session file and so could not be unit tested, which is the
  wrong place for the one function that turns a query parameter into a
  navigation.
- **The visitor's thread polls; the owner's streams.** A phone on bad mobile
  data drops an EventSource constantly, and polling recovers by itself. The
  owner is usually on a better connection and benefits from the stream.
- **Quiet hours and emergency priority are read, never recomputed.**
  `open_contact_session` already decides both in SQL against the owner's
  timezone window; duplicating that in TypeScript would let the two drift.
- **`pnpm tag:make-test`** exists because admin step 3 (batches, printing) is
  not built, so there is no real tag to test activation against.

## The 60 KB JavaScript budget was not met, and cannot be

Measured on a production build, compressed, for `/t/CODE`:

| | compressed |
|---|---|
| Scan page, total | **179 KB** |
| — of which the scan page's own code | **3.5 KB** (8.4 KB raw) |
| A legal page with no client components at all | **208 KB** |

The scan page ships *less* JavaScript than a page with no interactivity on
it, because it skips the site layout. Its own client code — reason tiles,
send, emergency, geolocation — is 3.5 KB.

The remaining ~175 KB is Next.js 16's App Router runtime (React, the router,
the server-components payload reader), which every page loads and which no
amount of care on this page can remove. **60 KB is not reachable while the
page is an App Router route.** Getting under it would mean serving
`/t/[code]` as a separate hand-written handler outside the App Router, which
is a real option but a bigger decision than this prompt covers.

What was done instead: no site menu, no footer, no analytics, one font at two
weights, no shared `Button`/`Field`/`Icon` imports on the page (they pull in
`class-variance-authority` and the whole icon set), no decoration, and a form
that works with JavaScript switched off.

## Not done

- **Photo attachments.** `allow_photo` is read and honoured, but the upload,
  server re-encode and EXIF strip are not built. The column and the bucket
  are ready for it.
- **Tag transfer** (`accept_tag_transfer`) — the function is live and the
  screen is not built.
- **Sell my car** (`sale_listings`) — not built.
- **Reminders** — the actions and the worker handler exist; there is no
  screen to create one yet, and nothing schedules `reminder.due`.
- **Printable tag at home** — not built; it needs the PDF work from the admin.
- **Private calls** — not built. `features.calls` is false, and the portal
  disables the switch while it is.
- **Webhook routes** for WhatsApp and SMS delivery receipts — not built, so
  `delivered` and `read` never arrive from a provider. The columns are
  written by the app where it can know (the owner opening a thread sets
  `acknowledged_at`).
- **Supabase "Send SMS" hook is off.** `/api/auth/sms-hook` is written and
  verifies its signature, but refuses with 501 until
  `SUPABASE_SMS_HOOK_SECRET` is set. Until then Supabase sends the codes
  itself; use a Supabase test phone number. To switch it on: Authentication →
  Hooks → Send SMS, point it at `https://<domain>/api/auth/sms-hook`, copy
  the signing secret into `SUPABASE_SMS_HOOK_SECRET`.
- **Nothing was written to the live database.** `pnpm tag:make-test` was
  blocked from running against it, so the end-to-end activation and message
  loop has not been exercised against real rows. Everything up to the
  database call is covered by the 64 passing Playwright tests.

## Design pass: login, portal and scan page

- **Sign-in is a split screen.** A drawn windscreen scene on one side — the
  product doing its job, as SVG so it costs no request and scales to any
  panel — and the form on the other. On a phone the artwork is dropped
  rather than squeezed above the form.
- **The scan page has a painted header** with the sheet lifted over it, an
  identity card for what was scanned, reason tiles with their own glyphs in
  two columns, and a Sent → Delivered → Read line on the reply screen. The
  header tone follows the state: navy for a normal tag, dark red for one
  reported lost.
- **Glyphs are drawn inline** in `src/features/scan/glyph.tsx`, about 400
  bytes each. The shared `Icon` component pulls in the whole lucide set,
  which this page cannot afford. Measured after the change: still 180 KB,
  so the design added nothing to the budget.
- **The plate is one chip, not two.** `get_public_tag` returns masked digits
  and letters separately; joining them is what makes it read as a plate.

### `/t/PREVIEW-car` and friends

The active state is what nearly every visitor sees and could not be looked
at without an activated tag in the database. `/t/PREVIEW-<type>` renders a
stand-in through the real page code — car, motorcycle, pet, home, paused,
retired, new. **Development only**: in a production build the prefix is
treated as an ordinary unknown code, which was tested on the built server.

## Per-type forms: already data-driven, now verified

Nothing about a tag type is hard-coded. `tag_types.fields` drives the owner's
form and `tag_type_reasons` drives the scan page's buttons, both read from
the live database:

| Type | Owner fills in | Reasons a stranger sees |
|---|---|---|
| car | nickname, make, model, colour, plate | 9 |
| motorcycle | nickname, make, model, colour, plate | 7 — no window or boot |
| home | nickname, details | 5 — delivery, visitor, door, water leak |
| item | nickname, colour, details | 2 |
| pet | nickname, colour, details | 2 |

The plate input appears only where `fields` contains `plate`. Staff can
change any of this in the admin without a deploy.

## `pnpm customer:make-test`

Creates a customer with consent already given, one asset and one activated
tag of **every** type, plus one unactivated car tag for walking the wizard.
Prints a magic link that signs you in without an SMS, since no SMS provider
is connected yet.

`pnpm customer:make-test --remove` deletes the account and frees the tags.

It has **not been run against the live database** — that write was blocked,
correctly, as it is production.

## Test customer: created and used against the live database

`pnpm customer:make-test` was run. It creates `+966500000001`, consent
already given, one activated tag of every type and one spare for the
wizard, and prints a link that signs you in without an SMS.

Running it again wipes the previous set first, so the tag count on the
portal home stays honest.

### `/[locale]/auth/catch`

Supabase returns a magic-link session in the URL **fragment**, which never
reaches the server, so the first link simply bounced back to the login page.
This page reads the fragment in the browser, calls `setSession` to write the
auth cookies, then replaces the URL so the access token does not sit in
history. Supabase recovery links and OAuth returns arrive the same way and
can use it.

### Two real bugs found by looking at the screens

- **The phone tab bar rendered on desktop too.** `AccountNav` returned both
  the fixed bar and the sidebar, and the layout called it twice. Split into
  `AccountTabBar` and `AccountNav`.
- **The delivery line showed three green ticks at once.** The colours were
  right but every step printed `✓`, so a grey tick still read as "delivered".
  Pending steps now show their number.

### Verified end to end on the live database

Scanned `TEST79M9WF`, chose a reason, sent. A `contact_sessions` row was
created and the visitor's page showed Sent with the other two steps pending.
The portal, signed in, listed all five tags with the right icon, details and
status per type.

## Portal frame rebuilt: a real fixed sidebar

The old navigation was a list of links sitting on the page background with
no panel of its own, scrolling away with the content. Replaced with a proper
app frame in `src/features/account/components/sidebar.tsx`:

- A **fixed navy column**, 17rem, pinned to the inline-start edge and
  scrolling independently. The page body is offset with `lg:ps-[17rem]`.
- **Right in Arabic, left in English**, with no second set of rules: the
  whole thing uses logical properties (`start-0`, `ps-`, `inset-y-`), so the
  mirror comes free.
- A **gold marker** on the start edge of the active item, which reads more
  clearly than colour alone and costs nothing in contrast.
- The nav list scrolls; the wordmark above and the **account strip** below
  stay put. The strip is always rendered — a new account with no name yet is
  no reason for the column to end in mid-air.
- A sticky header beside it, and the phone tab bar unchanged.

### Four bugs found by looking at the screens

- **The wordmark read "QRSAYYARA" in Arabic.** Latin text in an RTL
  container is reordered by the bidi algorithm, and the mark was two spans.
  It was wrong in five places, so it is now one `Wordmark` component with
  `dir="ltr"`. The scan page keeps its own inline copy on purpose: importing
  from `@/components` would pull Tailwind utilities into its JS budget.
- **The account strip never appeared.** It was behind `name || phone` and
  both were null.
- **`profiles.full_name` and `phone_e164` were never written** by
  `customer:make-test`. `phone_e164` is unique, an orphaned profile row from
  a deleted account still held the number, and the upsert failed with 23505
  — unchecked, so it failed silently on every run. The script now clears the
  number off any other row first and checks the error.
- **The sidebar showed a bare `+` instead of the number.** A precedence
  mistake of mine in `currentAccount`: `a ?? b ? c : d` parses as
  `(a ?? b) ? c : d`, so the profile's number was discarded and the string
  was built from the auth user's empty one. Written out explicitly now.
