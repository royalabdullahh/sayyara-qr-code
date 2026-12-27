# SAYYARAQR

QR tags for cars, motorbikes, homes, belongings and pets. Someone scans the
sticker, reaches the owner, and neither side ever sees the other's phone
number.

Arabic first, English second. Right-to-left throughout.

## What is in here

One repo, one deploy, three audiences:

| URL | Who | Login |
|---|---|---|
| `/ar` | anyone | no |
| `/ar/account` | people who bought a tag | every page |
| `/t/CODE` | anyone who scans a sticker | never |
| `/ar/admin` | staff | yes, plus MFA |

Plus a worker that sends the messages and runs the timed jobs.

Why one repo, and why `/t/CODE` sits outside the locale segment, is in
[CLAUDE.md](CLAUDE.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Running it

Needs Node 20+, pnpm and a Supabase project.

```bash
pnpm install
cp .env.example .env.local     # then fill it in
pnpm dev                       # http://localhost:3000
pnpm dev:worker                # in a second terminal
```

The schema is `supabase/migrations/0001_init.sql`. Run it in the Supabase
SQL editor; nothing here applies migrations by itself.

### Test data

```bash
pnpm admin:create          # the first staff account
pnpm customer:make-test    # a customer with one tag of every type
```

`customer:make-test` prints a sign-in link and the tag codes and PINs. In
development `/api/dev/signin` signs you in as that customer as often as you
like; it 404s in production.

## Checks

```bash
pnpm check     # typecheck, lint, unit tests
pnpm e2e       # Playwright, desktop and Pixel 7, both languages
```

## Where things live

```
src/app/[locale]/(site)      the public website and shop
src/app/[locale]/(account)   the customer portal
src/app/[locale]/admin       the staff dashboard
src/app/t/[code]             the scan page, its own light layout
src/features/<area>          feature code
src/lib                      shared helpers
src/worker                   the message and job worker
```

## Rules worth knowing before changing anything

- **The database is live and fixed.** Read the migration; do not invent
  column names. New SQL goes in a new migration file and is run by hand.
- **Every page and action is guarded twice** — once in the app, once by RLS
  or a `security definer` function.
- **Money is integer halalas.** VAT is extracted from an inclusive total,
  never added.
- **Everything outside the app is a mock** — WhatsApp, SMS, email, couriers.
  No payment provider is connected; cash on delivery only.
- **Logical properties only** (`ps-`/`pe-`/`ms-`/`me-`), never `left`/`right`.
- **The legal pages are drafts** with highlighted placeholders. A lawyer
  replaces them before launch.

State of play, decisions taken and what is still missing:
[docs/PROGRESS.md](docs/PROGRESS.md).
