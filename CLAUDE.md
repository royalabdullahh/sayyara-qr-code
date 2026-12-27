# SAYYARAQR — how this repo is laid out

One repo, one deploy, one domain. Three audiences, three entrances.

| URL | Who | Login |
|---|---|---|
| `sayaraqr.com/ar` | anyone | no |
| `sayaraqr.com/ar/account` | the person who bought a tag | yes, on every page |
| `sayaraqr.com/t/CODE` | a stranger who scanned a sticker | never |
| `sayaraqr.com/ar/admin` | staff | yes, plus MFA |

## Why one repo

The buyer's cart, orders and login are shared between the shop and the
portal. The homepage demo and the real scan page render through the same
components. The portal inbox and the scan page are two ends of one
conversation. Splitting them would mean copying the design system, the login,
the database types, the security rules and the message code, and then fixing
every bug more than once.

The QR address must stay short and permanent — `sayaraqr.com/t/CODE` — because
it is printed on stickers that cannot be reissued. It lives at `src/app/t/[code]`,
outside the `[locale]` segment, so no locale prefix ever enters a printed URL.

A separate host later (`my.sayaraqr.com`, `admin.sayaraqr.com`) is a routing
change, not a repo split. Nothing here prevents it.

## Where things go

```
src/app/[locale]/(site)      public website
src/app/[locale]/(account)   customer portal — login required on every page
src/app/[locale]/admin       staff dashboard — login + MFA
src/app/t/[code]             scan page — no login, its own light layout
src/features/<area>          feature code, one folder per area
src/lib                      shared helpers: action, supabase, utils, env
```

`src/lib` is the only place for shared logic. There is no `src/core`; adding
one would give shared code two homes.

## Rules that hold everywhere

- **The database is live and fixed.** Read `supabase/migrations/0001_init.sql`.
  Do not invent column names. New SQL goes in a new migration file and is
  never run against the project from here.
- **Three Supabase clients, all server-side.** `publicClient()` for catalogue
  reads, `userClient()` so RLS scopes rows to the signed-in person,
  `adminClient()` only after a role check. The service-role key never reaches
  a browser.
- **Every page and every action is guarded twice** — once in the app, once by
  RLS or a `security definer` function. Losing one is not enough to open a hole.
- **Money is integer halalas.** VAT is extracted from an inclusive total,
  never added.
- **Mock providers only** for WhatsApp, SMS, email, calls and couriers. No
  payment company, no payment SDK.
- **Arabic is the default**, RTL throughout, logical properties only
  (`ps-`/`pe-`/`ms-`/`me-`), never `left`/`right`. Arabic is never letter-spaced.
- **The design system is `src/app/globals.css`.** Use the tokens, never a raw
  hex in a component.

## The scan page is the exception

It has the tightest budget in the product: a stranger, outdoors, on slow
mobile data, who must reach the owner in about fifteen seconds. It keeps the
palette and drops the decoration — no blooms, no glass, no reveal animations,
no analytics, no site menu. It must work as a plain form with JavaScript off.
