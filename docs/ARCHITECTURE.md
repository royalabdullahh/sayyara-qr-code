# Architecture — admin dashboard

## Roles

Five roles, from `public.staff_role` in the schema. A person has exactly one,
in `public.staff_members`, and it can be switched off with `is_active`.

`super_admin` passes every check — that is written into `public.is_staff()`
in the database, and `requireStaff()` mirrors it in the app.

| Area | super_admin | operations | support | content | finance |
|---|---|---|---|---|---|
| Overview | ✅ | ✅ | ✅ | ✅ | ✅ |
| Orders — read | ✅ | ✅ | ✅ | — | ✅ |
| Orders — pack, ship, deliver | ✅ | ✅ | — | — | — |
| Orders — cancel, refund | ✅ | ✅ | — | — | ✅ |
| Tags — read | ✅ | ✅ | ✅ | — | — |
| Tags — batches, printing | ✅ | ✅ | — | — | — |
| Tags — reset PIN, pause, retire | ✅ | ✅ | ✅ | — | — |
| Tag types and scan reasons | ✅ | ✅ | — | ✅ | — |
| Shop — products, stock, packs | ✅ | ✅ | — | — | — |
| Shop — prices, discounts | ✅ | — | — | — | ✅ |
| Delivery zones, payment methods | ✅ | ✅ | — | — | ✅ |
| Customers | ✅ | ✅ | ✅ | — | — |
| Reveal a customer phone | ✅ | ✅ | ✅ | — | — |
| Bulk and partner requests | ✅ | ✅ | ✅ | — | — |
| Support tickets | ✅ | — | ✅ | — | — |
| Abuse reports | ✅ | ✅ | ✅ | — | — |
| Privacy requests | ✅ | — | ✅ | — | — |
| Content — homepage, FAQ, blog | ✅ | — | — | ✅ | — |
| Reviews — approve, reject | ✅ | — | ✅ | ✅ | — |
| Message templates | ✅ | — | ✅ | ✅ | — |
| Reports and CSV | ✅ | ✅ | — | — | ✅ |
| Settings — company, VAT | ✅ | — | — | — | ✅ |
| Settings — features, retention | ✅ | — | — | — | — |
| Staff and roles | ✅ | — | — | — | — |
| Audit log | ✅ | — | — | — | — |
| Failed jobs, retry | ✅ | ✅ | — | — | — |

The matrix is one object, `PERMISSIONS` in `src/features/admin/auth/roles.ts`.
The menu, `requireStaff()` and every action read from that same object, so a
role cannot be allowed in the menu and refused in the action, or the reverse.

## Two checks, not one

Every admin page and action is guarded twice:

1. **In the app** — `requireStaff('operations')` reads the session, looks up
   `staff_members`, and redirects or throws.
2. **In the database** — RLS, and `security definer` functions that take the
   actor's id. The service-role key bypasses RLS, so an admin action that uses
   `adminClient()` is only ever reached after step 1 has passed.

Losing either one is not enough to open a hole; losing both is.

## MFA

Supabase TOTP. A session that has not cleared its second factor can reach
`/admin/login` and nothing else. `APP_ENV=development` skips the requirement so
the dashboard can be worked on locally without an authenticator app; it is
checked against the literal string, so any other value, including unset, means
MFA is on.

## Printing

The browser never generates a print file. A batch is a row in `tag_batches`
with `status='queued'`; the worker picks it up, writes codes and PINs in
blocks of 1,000, renders the PDF, verifies it, and moves the row to `ready`.
That keeps a 20,000-tag batch off the request path entirely, and means a
browser that closes mid-batch changes nothing.

Files live in the private `print` bucket. Staff never get a bucket URL, only a
60-second signed link, and every link issued is written to `audit_logs`.

---

# Where each part lives

Decided when the customer portal and scan page were added. One repo, one
deploy, one domain; the alternative was copying the design system, login,
database types, security rules and message code into other repos and fixing
every bug more than once.

| Path | URL | Audience | Login |
|---|---|---|---|
| `src/app/[locale]/(site)` | `/ar` | anyone | no |
| `src/app/[locale]/(account)` | `/ar/account` | tag owners | every page |
| `src/app/t/[code]` | `/t/CODE` | anyone who scans | never |
| `src/app/[locale]/admin` | `/ar/admin` | staff | yes, plus MFA |

They share the shop's cart and orders, the Supabase clients, the design
tokens, the database types and the message code. The portal inbox and the
scan page are two ends of one `contact_sessions` row, so they cannot sensibly
live apart.

## Why the scan page sits outside `[locale]`

A printed sticker cannot be reissued, so its URL has to be short and
permanent: `sayaraqr.com/t/CODE`. Putting it under `[locale]` would print
`/ar/t/CODE` and tie a physical object to a language choice made once at the
factory. The page reads the phone's language instead and offers a switch.

That also keeps it out of the site layout entirely, which is what lets it
ship without the menu, the footer, the fonts the marketing pages load, or any
analytics.

## Serving it from another host later

`my.sayaraqr.com` or `admin.sayaraqr.com` is a rewrite in `next.config.ts`
plus a DNS record. Nothing in this layout stands in the way, and no code
moves. The decision to split hosts can be taken after launch, on evidence,
rather than now on a guess.

## Boundaries that must hold

- The portal requires a session on **every** page, enforced in one guard, not
  page by page.
- The scan page requires a session **nowhere**, and must never import from
  `(account)` or `admin`.
- Anything both need goes in `src/features/scan` or `src/lib` — never
  imported across route groups.
- Creating and printing QR codes belongs to the admin area. The portal may
  print a tag the owner already holds; it may not mint one.
