# SAYYARAQR — the whole project, in one file

QR tags for cars, motorbikes, homes, belongings and pets, sold in Saudi
Arabia. Someone scans the sticker, reaches the owner, and **neither side
ever sees the other's phone number.**

Arabic first, English second, right-to-left throughout.

---

## 1. What this is

One repository, one deployment, one domain. Four audiences:

| URL | Who | Login |
|---|---|---|
| `sayaraqr.com/ar` | anyone | no |
| `sayaraqr.com/ar/account` | people who bought a tag | every page |
| `sayaraqr.com/t/CODE` | a stranger who scanned a sticker | **never** |
| `sayaraqr.com/ar/admin` | staff | yes, plus MFA |

Plus a background worker that sends the messages and runs timed jobs.

**Why one repo:** the cart, orders and login are shared between the shop
and the portal; the homepage demo and the real scan page render through
the same components; the portal inbox and the scan page are two ends of
one conversation. Splitting them would mean copying the design system,
the login, the database types, the security rules and the message code —
and fixing every bug more than once.

**Why `/t/CODE` sits outside the locale segment:** the URL is printed on
stickers that cannot be reissued, so it must stay short and permanent. A
locale prefix would tie a physical object to a language chosen once at the
factory.

---

## 2. The colour palette

Every colour is a token in `@theme` in `src/app/globals.css`. **Use the
token, never a raw hex in a component.**

### Navy — structure

| Token | Hex | Used for |
|---|---|---|
| `navy-950` | `#060f1d` | deepest backgrounds, the sidebar |
| `navy-900` | `#0b1a2e` | dark sections, primary text, dark buttons |
| `navy-800` | `#12243f` | raised dark surfaces |
| `navy-700` | `#1a3154` | borders on dark, secondary dark text |
| `navy-600` | `#22436f` | links on light |
| `navy-500` | `#2f5d96` | blooms, roads, accents |
| `navy-400` | `#4a7cb8` | illustration fills |
| `navy-100` | `#dbe4f2` | faint fills on dark |

### Gold — action and accent only

| Token | Hex | Used for |
|---|---|---|
| `gold-700` | `#c09a2c` | pressed states |
| `gold-600` | `#dcb43d` | **gold text on a light ground** |
| `gold-500` | `#f5d458` | the primary button, active markers |
| `gold-400` | `#fae08a` | highlights |
| `gold-300` | `#fdecb8` | soft tints |
| `gold-100` | `#fef8e4` | the faintest wash |

> **`gold-500` on white is 1.45:1 and fails contrast.** Gold text never
> sits on a light ground — use `gold-600`, or navy text with a gold bar
> under it. Gold *fills* behind navy text are fine.

### Ground — the page

| Token | Hex | Used for |
|---|---|---|
| `page` | `#eef2fb` | the page itself |
| `page-2` | `#e3eaf8` | panel sections |
| `surface` | `#dde6f7` | raised areas, bands |
| `surface-2` | `#cdd9f0` | pressed and inset areas |
| `cream` | `#fdf8ec` | warm tint, used sparingly |

### Ink and lines

| Token | Hex | Used for |
|---|---|---|
| `ink` | `#0b1a2e` | body text |
| `ink-muted` | `#4e5c7d` | secondary text |
| `line` | `#cfdaef` | hairlines, card borders |
| `line-strong` | `#b4c5e3` | hover borders |

### Status and extras

| Token | Hex | Meaning |
|---|---|---|
| `success` | `#19b86a` | active, delivered, paid |
| `danger` | `#d64545` | lost, failed, emergency |
| `teal` | `#1d9c9c` | paused, in progress, live |
| `iris` | `#6b5ce7` | third accent, blooms only |

### Shape and motion

Radii `sm 10 · md 16 · lg 22 · xl 28 · 2xl 36`. Cards use `lg`.
Shadows `--shadow-soft · --shadow-lift · --shadow-float · --shadow-gold`.
Easing `--ease-out-soft` and `--ease-spring`.

**Every animation stops under `prefers-reduced-motion`.** No exceptions.

---

## 3. Where everything lives

```
src/app/[locale]/(site)        the public website and shop
src/app/[locale]/(account)     the customer portal
src/app/[locale]/admin         the staff dashboard
src/app/t/[code]               the scan page, its own light layout
src/app/api/                   route handlers
src/features/<area>            feature code, one folder per area
src/lib                        shared helpers only
src/worker                     the message and job worker
supabase/migrations            the schema — read it, do not guess
docs/                          this file and its siblings
```

`src/lib` is the only home for shared logic. There is no `src/core`.

---

## 4. Every section of the site

The homepage's order and visibility come from the `page_sections` table,
so staff can reorder it without a deploy. The current order:

| # | Section | File | What it does |
|---|---|---|---|
| 1 | Hero | `home/components/hero.tsx` | Light panel, dot field, road network with traffic, the car with its tag, headline, CTAs, stats |
| 2 | Trust bar | `trust-bar.tsx` | Five reassurances in a glass strip |
| 3 | **Products** | `products.tsx` | The four single tags — placed high so a ready buyer does not scroll past explainers |
| 4 | How it works | `how-it-works.tsx` | Four steps on a curved spine a car drives along as you scroll |
| 5 | Live demo | `live-demo.tsx` | Two phones; tap a reason and watch the alert travel |
| 6 | Packs | `packs.tsx` | Multi-tag bundles |
| 7 | Situations | `situations.tsx` | Bento grid of real reasons someone scans |
| 8 | Privacy | `privacy.tsx` | Dark block: the number is never revealed |
| 9 | Dashboard preview | — | reserved |
| 10 | Reviews | `reviews.tsx` | Approved customer reviews |
| 11 | Bulk | `bulk.tsx` | Fleets and businesses |
| 12 | FAQ | `faq.tsx` | Accordion, grouped by category |
| 13 | Final CTA | `final-cta.tsx` | Closing call to action |

### Other public pages

`/shop` and `/shop/[slug]` · `/cart` · `/checkout` · `/order/[orderNo]` ·
`/track` · `/demo` · `/how-it-works` · `/faq` · `/about` · `/contact` ·
`/bulk` · `/partners` · `/blog` and `/blog/[slug]` · and five legal pages
(`/privacy`, `/terms`, `/returns`, `/shipping`, `/complaints`).

> **The legal pages are drafts.** Every lawyer-decided fact is a
> highlighted `[placeholder]`. A lawyer replaces them before launch.

### The customer portal — `/[locale]/account`

Login on every page, enforced once in the route group's layout.

`/account` home · `/tags` and `/tags/[code]` · `/alerts` and `/alerts/[id]`
· `/orders` · `/settings` · `/safety` · `/activate`

### The scan page — `/t/CODE`

No login, ever. Its own light layout: no menu, no footer, no analytics.
Six states: active, lost, paused, not activated, retired, unknown code.

> It has the tightest budget in the product — a stranger, outdoors, on
> slow mobile data, who must reach the owner in about fifteen seconds. It
> must work as a plain form with JavaScript off.

### The admin — `/[locale]/admin`

Login plus MFA. Steps 1–2 are built (auth, roles, shell, tables,
overview). Batches, printing, orders, shop control and the rest are not.

---

## 5. Rules that hold everywhere

- **The database is live and fixed.** Read
  `supabase/migrations/0001_init.sql`. Do not invent column names. New SQL
  goes in a new migration file and is run by hand, never by a deployment.
- **Three Supabase clients, all server-side.** `publicClient()` for
  catalogue reads, `userClient()` so RLS scopes rows to the signed-in
  person, `adminClient()` only after a role check. The service-role key
  never reaches a browser.
- **Every page and action is guarded twice** — once in the app, once by
  RLS or a `security definer` function. Losing one is not enough to open
  a hole.
- **Money is integer halalas.** 49.00 SAR is `4900`. VAT is *extracted*
  from an inclusive total, never added.
- **Mock providers only** for WhatsApp, SMS, email, calls and couriers.
- **Logical properties only** (`ps-`/`pe-`/`ms-`/`me-`/`start-`/`end-`),
  never `left`/`right`. Arabic is never letter-spaced.
- **Never commit a secret.** `.env*` is gitignored; keep it that way.

---

## 6. Running it locally

Needs Node 20+, pnpm, and a Supabase project.

```bash
pnpm install
cp .env.example .env.local      # then fill it in
pnpm dev                        # http://localhost:3000
pnpm dev --port 3002            # or any other port
pnpm dev:worker                 # second terminal: the message worker
```

The schema is `supabase/migrations/0001_init.sql`. Run it in the Supabase
SQL editor — nothing here applies migrations by itself.

### Test data

```bash
pnpm admin:create          # the first staff account
pnpm customer:make-test    # a customer with one tag of every type
```

`customer:make-test` prints the tag codes and PINs. In development
`/api/dev/signin` signs you in as that customer as often as you like; it
404s in production.

### Checks

```bash
pnpm check     # typecheck, lint, unit tests
pnpm e2e       # Playwright, desktop and Pixel 7, both languages
pnpm build     # production build
```

---

## 7. Payment

**Cash on delivery only.** No gateway is connected and no keys exist in
this repository. Everything around payment is built and waiting:
`docs/PAYMENTS.md` tells the integration team exactly what to add.

---

## 8. What is not done

- Admin steps 3–9: batches, printing, orders, shop control, content,
  reports.
- Real WhatsApp, SMS and email providers — all mocked.
- Delivery receipts: no webhooks, so "delivered" never arrives from a
  provider.
- Photo attachments on the scan page, tag transfer screen, sell-my-car,
  reminder scheduling, print-at-home.
- The legal placeholders.

`docs/PROGRESS.md` keeps the running record and the decisions behind it.

---

## 9. Deployment

The repository is connected to **Vercel** and deploys automatically on
every push to `main`:

```
https://github.com/royalabdullahh/sayyara-qr-code  →  sayyara-qr-code.vercel.app
```

```bash
git push origin main       # that is the whole deploy
```

### Environment variables on Vercel

Set these in **Project → Settings → Environment Variables**. They are not
in the repository and never should be.

| Variable | Needed at | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | build + run | Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | build + run | safe in the browser |
| `SUPABASE_SERVICE_ROLE_KEY` | run only | **bypasses every RLS rule** |
| `TAG_PIN_PEPPER` | run only | tag PINs become unverifiable if it changes |
| `ENCRYPTION_KEY` | run only | AES-256-GCM |
| `VISITOR_HASH_SALT` | run only | scanner pseudonyms |
| `SITE_URL` | build + run | the real domain, for canonicals and sitemap |
| `TAG_BASE_URL` | run only | `https://sayaraqr.com/t` — printed on stickers |
| `TURNSTILE_SECRET_KEY` | run only | Cloudflare test key by default |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | build + run | |

> **`NEXT_PUBLIC_*` must exist at build time**, or the build bakes in
> empty values and the site renders from seed fallbacks.

### Before a deploy

```bash
pnpm check && pnpm build
```

If the change needs new SQL, **run it in the Supabase SQL editor first**.
A deployment never touches the schema.

### After a deploy

Check `/api/health`, then both homepages, the login page, a test tag's
scan page at `/t/CODE`, and that `/ar/admin` asks for a login.

### The worker is not on Vercel

`pnpm worker` is a long-running process; Vercel functions are not. It
needs its own host — a small container or VM with the same environment
variables. Until it runs somewhere, outbox events queue up and no
messages are sent. See `docs/DEPLOYMENT.md` for the DigitalOcean plan.
