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
