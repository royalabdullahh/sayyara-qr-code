'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { action, fail, ok } from '@/lib/action';
import { adminClient } from '@/lib/supabase/server';
import { getOrCreateCartId, cartEnabled } from './cart-store';

const uuid = z.string().uuid();

/** Adds a variant, or increases it if already in the cart. */
export const addToCart = action({
  input: z.object({
    variantId: uuid,
    qty: z.number().int().min(1).max(50).default(1),
    locale: z.enum(['ar', 'en']).default('ar'),
  }),
  limit: { requests: 40, windowMs: 60_000, name: 'cart:add' },
  handler: async ({ variantId, qty, locale }) => {
    if (!cartEnabled()) return fail('cart_unavailable');

    const sb = adminClient();

    // Check it is really on sale and in stock before touching the cart.
    const { data: variant } = await sb
      .from('product_variants')
      .select('id, stock_qty, is_active')
      .eq('id', variantId)
      .maybeSingle()
      .overrideTypes<{ id: string; stock_qty: number; is_active: boolean } | null>();

    if (!variant || !variant.is_active) return fail('unavailable');
    if (variant.stock_qty < qty) return fail('out_of_stock');

    const cartId = await getOrCreateCartId(locale);

    const { data: existing } = await sb
      .from('cart_items')
      .select('qty')
      .eq('cart_id', cartId)
      .eq('variant_id', variantId)
      .maybeSingle()
      .overrideTypes<{ qty: number } | null>();

    const nextQty = Math.min((existing?.qty ?? 0) + qty, 50, variant.stock_qty);

    const { error } = existing
      ? await sb.from('cart_items').update({ qty: nextQty }).eq('cart_id', cartId).eq('variant_id', variantId)
      : await sb.from('cart_items').insert({ cart_id: cartId, variant_id: variantId, qty: nextQty });

    if (error) return fail('server_error');

    revalidatePath('/', 'layout');
    return ok({ qty: nextQty });
  },
});

/** Sets an exact quantity. Zero removes the line. */
export const setCartQty = action({
  input: z.object({ variantId: uuid, qty: z.number().int().min(0).max(50) }),
  limit: { requests: 60, windowMs: 60_000, name: 'cart:qty' },
  handler: async ({ variantId, qty }) => {
    if (!cartEnabled()) return fail('cart_unavailable');
    const sb = adminClient();
    const cartId = await getOrCreateCartId();

    if (qty === 0) {
      await sb.from('cart_items').delete().eq('cart_id', cartId).eq('variant_id', variantId);
      revalidatePath('/', 'layout');
      return ok({ qty: 0 });
    }

    const { data: variant } = await sb
      .from('product_variants')
      .select('stock_qty')
      .eq('id', variantId)
      .maybeSingle()
      .overrideTypes<{ stock_qty: number } | null>();
    if (!variant) return fail('unavailable');

    const capped = Math.min(qty, variant.stock_qty);
    if (capped < 1) return fail('out_of_stock');

    await sb.from('cart_items').update({ qty: capped }).eq('cart_id', cartId).eq('variant_id', variantId);
    revalidatePath('/', 'layout');
    return ok({ qty: capped });
  },
});

export const removeFromCart = action({
  input: z.object({ variantId: uuid }),
  limit: { requests: 60, windowMs: 60_000, name: 'cart:remove' },
  handler: async ({ variantId }) => {
    if (!cartEnabled()) return fail('cart_unavailable');
    const cartId = await getOrCreateCartId();
    await adminClient().from('cart_items').delete().eq('cart_id', cartId).eq('variant_id', variantId);
    revalidatePath('/', 'layout');
    return ok({ removed: true });
  },
});

/**
 * Stores a discount code after checking it is real and still usable. The
 * saving itself is calculated again by place_order, so a code that expires
 * between here and checkout cannot be banked.
 */
export const applyDiscount = action({
  input: z.object({ code: z.string().trim().min(3).max(30) }),
  limit: { requests: 10, windowMs: 60_000, name: 'cart:discount' },
  handler: async ({ code }) => {
    if (!cartEnabled()) return fail('cart_unavailable');
    const sb = adminClient();
    const upper = code.toUpperCase();

    const { data } = await sb
      .from('discount_codes')
      .select('code, is_active, starts_at, ends_at, max_uses, used_count')
      .eq('code', upper)
      .maybeSingle()
      .overrideTypes<{
        code: string;
        is_active: boolean;
        starts_at: string;
        ends_at: string | null;
        max_uses: number | null;
        used_count: number;
      } | null>();

    const now = Date.now();
    const valid =
      data &&
      data.is_active &&
      new Date(data.starts_at).getTime() <= now &&
      (!data.ends_at || new Date(data.ends_at).getTime() > now) &&
      (data.max_uses === null || data.used_count < data.max_uses);

    if (!valid) return fail('discount_invalid');

    const cartId = await getOrCreateCartId();
    await sb.from('carts').update({ discount_code: upper }).eq('id', cartId);
    revalidatePath('/', 'layout');
    return ok({ code: upper });
  },
});

export const clearDiscount = action({
  input: z.object({}),
  handler: async () => {
    if (!cartEnabled()) return fail('cart_unavailable');
    const cartId = await getOrCreateCartId();
    await adminClient().from('carts').update({ discount_code: null }).eq('id', cartId);
    revalidatePath('/', 'layout');
    return ok({ cleared: true });
  },
});
