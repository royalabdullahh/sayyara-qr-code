# Signing in to the customer portal

The customer portal is **`/ar/login`** (or `/en/login`) on the **website**, not
the dashboard. Address while running locally:

```
http://localhost:3000/ar/login
```

## How it works — and why nothing arrives yet

The portal has **no password**. A customer types their Saudi mobile number and
receives a code by SMS. That was a deliberate choice: every customer already
has the phone the tag alerts go to, and a password is one more thing to lose.

The SMS is sent by **Supabase**, not by our worker. Supabase needs an SMS
provider before it will send anything. Right now it has none — asking for a
code returns:

```
Unsupported phone provider (status 400)
```

So the account below exists and is confirmed, but **no code can reach you**
until one of the two options underneath is done. Both are things only you can
do, in the Supabase dashboard.

## The test customer that has been created

| | |
|---|---|
| Phone | `+966 50 000 0001` |
| Name | Test Customer |
| Phone confirmed | yes |

It has no orders and no tags yet, so the portal will show empty states.

## Option A — a test number, free, two minutes

Supabase lets you fix a number to a fixed code without any provider. Best for
development.

1. Supabase dashboard → **Authentication** → **Sign In / Providers** → **Phone**
2. Turn **Enable phone provider** on.
3. Open **Test OTP** (further down the same page).
4. Add a row:
   - Phone: `966500000001` *(no `+`)*
   - OTP: `123456`
5. Save.

Then at `http://localhost:3000/ar/login`:
- Phone: `0500000001` (or `500000001` — the form accepts either)
- Code: `123456`

No SMS is sent and nothing is charged. The number only works in this one
project, and the fixed code is ignored for every other number.

## Option B — real SMS, for going live

Needed before real customers can sign in.

1. Create an account with **Twilio**, **MessageBird**, **Vonage** or
   **Textlocal** — Supabase supports these.
2. In Twilio: get the **Account SID**, **Auth Token**, and a
   **Messaging Service SID** (a number alone will not deliver to Saudi).
3. Supabase dashboard → **Authentication** → **Sign In / Providers** →
   **Phone** → choose Twilio and paste the three values.
4. Send yourself a code to check.

Saudi delivery usually also needs a registered **Sender ID** with the CITC.
Twilio's support can arrange it; allow a few days.

## Making more customers

There is no "add customer" screen, by design: a customer creates their own
account the first time they sign in, and the dashboard's Customers tab is for
looking them up, not for making them.

Once Option A or B is done, any number that signs in becomes a customer
automatically. To make one up front without signing in, ask and I will add a
small script like the one used for the account above.

## What a customer sees

`/account` — their tags, orders, alerts, vehicles, safety contacts and
settings. Everything there is scoped to them by row-level security, so one
customer can never read another's rows even if they guess an id.
