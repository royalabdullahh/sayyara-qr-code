# Connecting an online payment gateway

**For the integration team.** Everything around payment is built. Nothing
is connected, and no keys exist in this repo. This is what to add, and
where.

Today the site takes **cash on delivery only**. That path is complete and
tested.

---

## What already exists

| Piece | Where | State |
|---|---|---|
| `payment_method` enum | `supabase/migrations/0001_init.sql` | `mada`, `card`, `apple_pay`, `stc_pay`, `tabby`, `tamara`, `cod` — ready |
| `payments` table | same | ready |
| `PaymentProvider` interface | `src/worker/providers/types.ts` | ready |
| Provider registry | `src/features/payments/providers.ts` | **empty — you fill this** |
| Method list and rules | `src/features/payments/methods.ts` | ready |
| Checkout UI | `src/features/checkout/components/checkout-form.tsx` | shows unconnected methods as "coming soon" |
| Webhook endpoint | `src/app/api/payments/webhook/[provider]/route.ts` | ready |
| `mark_order_paid` | database function | ready |
| On/off switches | `site_settings.payment_methods` | all online methods `false` |

---

## The four steps

### 1. Write the provider

A new file in `src/features/payments/`, for example `tap.ts`. It has to
satisfy `PaymentProvider` from `src/worker/providers/types.ts`:

```ts
export interface PaymentProvider {
  readonly name: string;

  createPayment(input: {
    orderId: string;
    orderNo: string;
    amountHalalas: number;   // integer halalas, never riyals
    currency: 'SAR';
    returnUrl: string;
  }): Promise<
    | { ok: true; providerPaymentId: string; redirectUrl?: string }
    | { ok: false; error: string }
  >;

  /** Re-reads the payment from the gateway. Never trust the browser. */
  getPayment(providerPaymentId: string): Promise<{
    status: 'pending' | 'paid' | 'failed';
    amountHalalas: number;
  }>;

  /** Confirms a webhook really came from the gateway. */
  verifyWebhook(rawBody: string, signature: string): boolean;
}
```

### 2. Register it

In `src/features/payments/providers.ts`:

```ts
const PROVIDERS: Partial<Record<PaymentMethod, () => PaymentProvider>> = {
  mada: () => tapProvider(),
  card: () => tapProvider(),
};
```

### 3. Mark the method connected

In `src/features/payments/methods.ts`:

```ts
export const CONNECTED: readonly PaymentMethod[] = ['mada', 'card'];
```

The two lists must agree. `assertProvidersMatch()` throws if they drift.

### 4. Add the keys

To the environment, never to the repo. Add the names to `.env.example`
with empty values so the next person knows they exist.

```
PAYMENT_PROVIDER_SECRET_KEY=
PAYMENT_PROVIDER_PUBLIC_KEY=
PAYMENT_PROVIDER_WEBHOOK_SECRET=
```

Then switch the method on in the admin, which writes
`site_settings.payment_methods`.

---

## The webhook

Point the gateway's dashboard at:

```
https://<domain>/api/payments/webhook/<method>
```

for example `/api/payments/webhook/mada`.

The route already does the right things in the right order, and that order
must not be rearranged:

1. **Store the raw event first**, in `webhook_events`. If everything after
   this fails, the event is still on disk and can be replayed.
   `(provider, event_id)` is unique, so a replayed webhook is harmless.
2. **Verify the signature.** An unverified webhook is an open door to
   marking any order paid.
3. **Re-read the payment from the gateway**, rather than believing the
   webhook body.
4. **Call `mark_order_paid`**, which re-checks the amount against the order
   and refuses a mismatch.

It returns `200` even for events it ignores: a gateway that receives an
error retries forever.

---

## Rules that are not negotiable

- **Money is integer halalas.** 49.00 SAR is `4900`. Never a float.
- **VAT is extracted from an inclusive total, never added.** The price
  shown already contains it. See `src/lib/utils/money.ts`.
- **The browser is never trusted for an amount.** `place_order` recomputes
  the total from the catalogue; `mark_order_paid` re-checks it again.
- **No key in the repo.** `.env*` is gitignored; keep it that way.
- **Do not change `place_order`, `mark_order_paid` or the `payments`
  table.** They already handle the cases that matter, including a payment
  that arrives after the order was cancelled.

---

## Testing without a live gateway

`src/worker/providers/mock.ts` has a mock payment provider with the same
interface. Register it against a method to walk the whole flow — checkout,
redirect, webhook, order marked paid — before any real keys exist.

---

## What is deliberately not here

No gateway SDK, no merchant account, no API keys, and no provider chosen.
That decision and those credentials belong to whoever holds the merchant
account. Everything on this side is ready for them.
