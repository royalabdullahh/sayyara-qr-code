# Scan page and messages

`src/app/t/[code]` — what a stranger sees after scanning a sticker, and the
message system behind it. No login, ever. Outside `[locale]` so the printed
URL stays `sayaraqr.com/t/CODE`.

A stranger beside a car, on slow mobile data, in the sun, must reach the owner
in about fifteen seconds.

## Database functions — exact signatures, already live

- `get_public_tag(p_code)` → `{state}` of `not_activated`, `retired`,
  `paused`, `lost`, `active`. On active/lost also: type, type_name, title,
  icon, `details` (only what `tag_types.public_fields` allows; the plate comes
  back already masked), `reasons` (emergency excluded), `allow_message`,
  `allow_call`, `allow_photo`, `show_emergency`, `has_medical`,
  `status_message` (already blanked once `status_until` passes).
  **Render from exactly this and nothing else.**
- `record_scan(p_code, p_visitor_hash, p_device, p_city, p_country)` — call it
  *after* the page is sent, never in the render path.
- `open_contact_session(p_code, p_reason, p_token_hash, p_visitor_hash,
  p_locale, p_body, p_attachment, p_lat, p_lng, p_accuracy)` → errors
  `unavailable`, `bad_reason`, `blocked`, `messages_off`.
  It decides quiet hours itself and raises emergencies at priority 1 — do not
  re-decide either in the app. A blocked visitor can still raise an
  emergency; that is deliberate.

The visitor's only key to the conversation is `token_hash`: raw token in the
cookie, hash in the row, exactly as the guest cart does it.

## Budget

Under 60 KB of compressed JavaScript. Works as a plain form with JavaScript
off — a Server Action post, not a fetch. No menu, no footer, no analytics, no
decoration. `noindex`, `no-referrer`, conversations never cached.

## Steps

1. **The page** — all six states, each a calm screen; an unknown code must not
   look like the visitor's mistake. Reasons, title and details come from the
   tag type.
2. **Sending** — `open_contact_session`, 24-hour HttpOnly cookie, Turnstile,
   rate limits. A blocked visitor sees the same text as anyone else. Photos
   shrunk on the phone, re-encoded and stripped of EXIF on the server.
3. **Message engine in the worker** — WhatsApp with three reply buttons, SMS
   fallback after 60 seconds, contacts who opted into normal alerts. Every
   message written to `notifications` with its unique `dedupe_key` *before*
   sending, which is what makes a retry safe. No phone numbers or medical
   data in `notifications.payload`. Webhooks verified and stored in
   `webhook_events` first.
4. **Live reply** — Sent → Delivered → the owner's answer, over SSE with
   polling fallback. One more message allowed. Closes after 24 hours.
5. **Emergency** — kept apart, second tap to confirm, shows 997 and 911/999
   first because we are not an emergency service. Priority queue, both
   channels at once, location optional. "I'm handling it" shown to everyone.
   Medical only if the feature flag **and** `tag_settings.show_medical`.
6. **Private calls** — interface, mock and number-confirmation screen, behind
   `features.calls`, which is false. Number encrypted into
   `scanner_phone_enc`, never shown to the owner.
7. **Finish** — two-browser Playwright in both languages; break Valkey,
   WhatsApp, both channels, location and the connection, and make sure the
   visitor always sees an honest message; report JS size and slow-4G timing.
