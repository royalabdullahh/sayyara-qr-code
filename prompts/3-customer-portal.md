# Customer portal

`src/app/[locale]/(account)` — the private area for someone who bought a tag.
Login on every page. Must be easy for a person who has never used a dashboard,
on a phone, in Arabic.

## Database functions — exact signatures, already live

- `activate_tag(p_code text, p_pin_hash text, p_user_id uuid, p_asset_id uuid)`
  → `{ok}`, or error: `not_found`, `already_activated`, `locked` (+`until`),
  `asset_mismatch`, `wrong_pin` (+`attempts_left`). Five wrong PINs lock the
  tag for an hour.
  **The asset must already exist, belong to the caller, and be the same type
  as the tag.** So the car is added *before* the PIN step, not after.
  `p_pin_hash` is HMAC-SHA256(`TAG_PIN_PEPPER`, code ‖ pin) — helper in
  `src/lib/utils/crypto.ts`. The raw PIN never reaches the database.
- `accept_tag_transfer(p_token_hash, p_user_id, p_user_phone)` → `{ok}`, or
  `invalid`, `expired`, `wrong_phone`. It already wipes `tag_settings`,
  `blocked_visitors` and `scan_events` and expires open sessions, so "old data
  does not move" is enforced in SQL; the screen only has to say so.
- `get_public_tag(p_code)` — for the "what strangers see" preview.

## Tables and their limits

`assets` (nickname ≤60, details ≤200, plate_digits 1–4, plate_letters_en 1–3),
`tag_settings` (status_message ≤140), `emergency_contacts` (max 5, priority
1–5), `reminders` (kinds fixed by a check constraint, notify_days_before
default `{30,7,1}`), `sale_listings` (≤12 images, has a slug), `consents`
(kinds fixed by a check constraint), `data_requests` (30-day `due_at`),
`tag_transfers`, `contact_sessions`, `contact_messages`, `blocked_visitors`.

## Steps

1. **Login** — phone + one-time code, Supabase Auth, no password. Mock SMS
   writes the code to the server console. Limits: 1/min and 5/hour per
   number, 20/hour per IP, plus Turnstile. Consent written to `consents`.
   Guest cart and earlier orders with the same verified phone join the
   account. Redirect only to paths inside this site.
2. **Activation, under 90 seconds** — scan or type the code, log in, add the
   car, enter the PIN. Every `activate_tag` error mapped to plain Arabic that
   says what to do next. Ends with "send myself a test alert".
3. **Home and tags** — my tags and their state; pause, lost, edit, what
   strangers may do, quiet hours, status message with an end time, move to
   another car, scan history with cursor paging, live preview from
   `get_public_tag`, transfer. `allow_call` and `show_medical` stay disabled
   while the matching `site_settings.features` flag is false.
4. **Alerts** — inbox with paging, SSE with polling fallback, quick replies,
   block, report. The scanner's number is never shown;
   `contact_sessions.scanner_phone_enc` is never decrypted here.
   Build the thread so the scan page can reuse it.
5. **Safety and extras** — emergency contacts with opt-in and opt-out,
   reminders sent by the worker, sell-my-car listing, "where I parked" stored
   only on the device, medical hidden while the feature flag is false.
6. **Orders and account** — orders, tracking, invoice, review after delivery,
   profile, export my data, delete my account (tags freed, personal data
   removed, order records kept).
7. **Finish** — every query scoped to the signed-in person on the server; a
   test that tries to reach another person's tag, vehicle, alert, contact,
   order and listing and expects refusal; Playwright at phone size in both
   languages.

## Testing without the admin dashboard

Admin step 3 (batches and printing) is not built, so there is no real tag.
`pnpm tag:make-test` inserts one tag with a known PIN, prints the code and
PIN, and can delete it again.
