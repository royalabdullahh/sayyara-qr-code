'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { action, fail, ok, verifyTurnstile } from '@/lib/action';
import { adminClient } from '@/lib/supabase/server';
import { getCart, cartEnabled } from '@/features/cart/cart-store';
import { toE164Saudi } from '@/lib/utils/phone';
import type { PlaceOrderResult } from '@/lib/supabase/types';

/**
 * Placing an order.
 *
 * Every number — prices, discount, delivery, VAT, stock — is recalculated
 * inside the place_order SQL function. Nothing the browser sends about
 * money is trusted; the form only supplies who and where.
 *
 * The idempotency key comes from the browser and is unique per attempt,
 * so a double click, a back-then-resubmit, or a refresh all land on the
 * same order rather than making a second one.
 */

const addressSchema = z.object({
  city: z.string().trim().min(2).max(60),
  district: z.string().trim().min(2).max(80),
  street: z.string().trim().min(2).max(120),
  building_no: z.string().trim().max(20).optional().or(z.literal('')),
  postal_code: z
    .string()
    .trim()
    .regex(/^\d{5}$/, 'invalid_postal')
    .optional()
    .or(z.literal('')),
  notes: z.string().trim().max(300).optional().or(z.literal('')),
});

export const placeOrder = action({
  input: z.object({
    name: z.string().trim().min(2, 'required').max(120),
    phone: z.string().trim().min(6),
    email: z.string().trim().email('invalid_email').optional().or(z.literal('')),
    address: addressSchema,
    method: z.enum(['cod']), // only cash on delivery is switched on today
    locale: z.enum(['ar', 'en']).default('ar'),
    idempotencyKey: z.string().uuid(),
    turnstileToken: z.string().optional(),
  }),
  limit: { requests: 8, windowMs: 60_000, name: 'checkout:place' },
  handler: async (input) => {
    if (!cartEnabled()) return fail('cart_unavailable');

    if (!(await verifyTurnstile(input.turnstileToken))) {
      return fail('captcha_failed');
    }

    // Normalise before the database sees it, so one person always has one
    // phone number however they typed it.
    const phone = toE164Saudi(input.phone);
    if (!phone) return fail('invalid_phone', 'phone');

    const cart = await getCart();
    if (!cart.id || !cart.lines.length) return fail('cart_empty');

    const sb = adminClient();
    const { data, error } = await sb.rpc('place_order', {
      p_cart_id: cart.id,
      p_idempotency_key: input.idempotencyKey,
      p_user_id: null,
      p_name: input.name,
      p_phone: phone,
      p_email: input.email || null,
      p_address: {
        city: input.address.city.trim().toLowerCase(),
        city_label: input.address.city.trim(),
        district: input.address.district,
        street: input.address.street,
        building_no: input.address.building_no || null,
        postal_code: input.address.postal_code || null,
        notes: input.address.notes || null,
      },
      p_method: input.method,
      p_locale: input.locale,
      p_utm: {},
    });

    if (error) {
      console.error('[checkout] place_order failed', error);
      return fail('server_error');
    }

    const result = data as PlaceOrderResult;
    if (!result?.ok) {
      // These are expected refusals with a message the form can show.
      return fail(result?.error ?? 'server_error');
    }

    revalidatePath('/', 'layout');
    return ok({
      orderNo: result.order_no,
      orderId: result.order_id,
      total: result.total,
      replayed: result.replayed,
    });
  },
});

/** Delivery cost and dates for the city the person has just chosen. */
export const quoteDelivery = action({
  input: z.object({ city: z.string().trim().min(2).max(60) }),
  limit: { requests: 40, windowMs: 60_000, name: 'checkout:quote' },
  handler: async ({ city }) => {
    const { zoneForCity } = await import('@/lib/data/catalogue');
    const zone = await zoneForCity(city);
    if (!zone) return fail('no_delivery');

    const cart = await getCart();
    const free =
      zone.free_over_halalas !== null && cart.subtotalHalalas >= zone.free_over_halalas;

    return ok({
      feeHalalas: free ? 0 : zone.fee_halalas,
      codFeeHalalas: zone.cod_enabled ? zone.cod_fee_halalas : 0,
      codEnabled: zone.cod_enabled,
      etaMin: zone.eta_days_min,
      etaMax: zone.eta_days_max,
      freeShipping: free,
    });
  },
});

/** Order tracking by number + phone, rate limited against guessing. */
export const trackOrder = action({
  input: z.object({
    orderNo: z.string().trim().min(3).max(30),
    phone: z.string().trim().min(6),
  }),
  limit: { requests: 6, windowMs: 60_000, name: 'track' },
  handler: async ({ orderNo, phone }) => {
    const e164 = toE164Saudi(phone);
    if (!e164) return fail('not_found');

    const sb = adminClient();
    const { data } = await sb
      .from('orders')
      .select('order_no, status, payment_status, total_halalas, created_at, contact_phone')
      .eq('order_no', orderNo.trim().toUpperCase())
      .maybeSingle()
      .overrideTypes<{
        order_no: string;
        status: string;
        payment_status: string;
        total_halalas: number;
        created_at: string;
        contact_phone: string;
      } | null>();

    // One message whether the order is missing or the phone is wrong, so
    // the form cannot be used to discover which order numbers exist.
    if (!data || data.contact_phone !== e164) return fail('not_found');

    return ok({
      orderNo: data.order_no,
      status: data.status,
      paymentStatus: data.payment_status,
      totalHalalas: data.total_halalas,
      createdAt: data.created_at,
    });
  },
});
