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
