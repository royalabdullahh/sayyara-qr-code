# SAYYARAQR Code — Build Progress

Brand: **SAYYARAQR Code** (ar: سيارة كيو آر كود). Default locale `ar`, secondary `en`.
Database: live in Supabase, schema mirrored at `supabase/migrations/0001_init.sql`.

## Status

- [x] 0. Repo init, docs scaffold, design reference saved
- [ ] 1. Project base (Next.js, env, Supabase clients, helpers, worker, Docker)
- [ ] 2. Design system
- [ ] 3. Homepage (13 sections)
- [ ] 4. Shop (list, product, cart, checkout, tracking)
- [ ] 5. Other pages
- [ ] 6. Finish (SEO, Turnstile, Playwright, Lighthouse, review pass)

## Decisions taken without asking

| # | Decision | Why |
|---|---|---|
| 1 | Brand is **SAYYARAQR Code**; the `QRCarTag` wordmark in the design image is reference for layout/colour only | User answered "SAYYARAQR code" |
| 2 | `.env.local` written with blank placeholders; user fills real Supabase keys | Service-role key bypasses RLS, not pasted into chat |
| 3 | DB types hand-written from `0001_init.sql` unless the Supabase CLI is logged in | CLI login not available in this session |

## Notes

- `site_settings.payment_methods` currently has only `cod: true`. No payment SDK is installed.
- All external providers (WhatsApp, SMS, email, voice, courier) are mock implementations behind interfaces.
