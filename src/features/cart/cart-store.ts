import 'server-only';
import { cookies } from 'next/headers';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';
import { randomToken, sha256 } from '@/lib/utils/crypto';
import { getProducts, type ProductWithVariants } from '@/lib/data/catalogue';
import type { ProductVariantRow, VariantContentRow } from '@/lib/supabase/types';

/**
 * The cart.
 *
 * A guest gets a random token in a cookie; only its SHA-256 lands in the
 * database. A leaked database therefore cannot be used to open anyone's
 * cart, and the cookie is HttpOnly so no script can read it.
 *
 * Quantities and the discount code are stored, never prices: the total is
 * recomputed by place_order from the catalogue at the moment of purchase.
 */

const COOKIE = 'sq_cart';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days, matching carts.expires_at

export type CartLine = {
  variantId: string;
  qty: number;
  sku: string;
  productSlug: string;
  productName: { ar: string; en: string };
  variantName: { ar: string; en: string };
  unitPriceHalalas: number;
  lineTotalHalalas: number;
  stockQty: number;
  contents: VariantContentRow[];
};

export type Cart = {
  id: string | null;
  lines: CartLine[];
  discountCode: string | null;
  subtotalHalalas: number;
  count: number;
};

export const EMPTY_CART: Cart = {
  id: null,
  lines: [],
  discountCode: null,
  subtotalHalalas: 0,
  count: 0,
};

/** True when carts can actually be persisted. */
export function cartEnabled(): boolean {
  return hasSupabase() && hasServiceRole();
}

/** Reads the guest token, creating one if this is a first visit. */
async function readToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(COOKIE)?.value ?? null;
}

export async function ensureToken(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(COOKIE)?.value;
  if (existing) return existing;

  const token = randomToken();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  });
  return token;
}

/** Finds this visitor's cart row, or makes one. */
export async function getOrCreateCartId(locale: 'ar' | 'en' = 'ar'): Promise<string> {
  const token = await ensureToken();
  const hash = sha256(token);
  const sb = adminClient();

  const { data: found } = await sb
    .from('carts')
    .select('id')
    .eq('token_hash', hash)
    .maybeSingle()
    .overrideTypes<{ id: string } | null>();
  if (found?.id) return found.id;

  const { data, error } = await sb
    .from('carts')
    .insert({ token_hash: hash, locale })
    .select('id')
    .single()
    .overrideTypes<{ id: string }>();
  if (error) throw error;
  return data.id;
}

/** Joins the stored quantities to live catalogue prices. */
export async function getCart(): Promise<Cart> {
  if (!cartEnabled()) return EMPTY_CART;

  const token = await readToken();
  if (!token) return EMPTY_CART;

  try {
    const sb = adminClient();
    const { data: cart } = await sb
      .from('carts')
      .select('id, discount_code')
      .eq('token_hash', sha256(token))
      .maybeSingle()
      .overrideTypes<{ id: string; discount_code: string | null } | null>();
    if (!cart) return EMPTY_CART;

    const { data: items } = await sb
      .from('cart_items')
      .select('variant_id, qty')
      .eq('cart_id', cart.id)
      .overrideTypes<{ variant_id: string; qty: number }[]>();
    if (!items?.length) {
      return { ...EMPTY_CART, id: cart.id, discountCode: cart.discount_code };
    }

    const products = await getProducts();
    const index = new Map<string, { product: ProductWithVariants; variant: ProductVariantRow & { contents: VariantContentRow[] } }>();
    for (const p of products) {
      for (const v of p.variants) index.set(v.id, { product: p, variant: v });
    }

    const lines: CartLine[] = [];
    for (const item of items) {
      const hit = index.get(item.variant_id);
      // A variant that has been withdrawn simply drops out of the cart,
      // rather than breaking the page.
      if (!hit) continue;
      const { product, variant } = hit;
      lines.push({
        variantId: variant.id,
        qty: item.qty,
        sku: variant.sku,
        productSlug: product.slug,
        productName: product.name,
        variantName: variant.name,
        unitPriceHalalas: variant.price_halalas,
        lineTotalHalalas: variant.price_halalas * item.qty,
        stockQty: variant.stock_qty,
        contents: variant.contents ?? [],
      });
    }

    return {
      id: cart.id,
      lines,
      discountCode: cart.discount_code,
      subtotalHalalas: lines.reduce((s, l) => s + l.lineTotalHalalas, 0),
      count: lines.reduce((s, l) => s + l.qty, 0),
    };
  } catch {
    return EMPTY_CART;
  }
}

/** Just the badge number in the header: cheaper than loading the whole cart. */
export async function getCartCount(): Promise<number> {
  if (!cartEnabled()) return 0;
  const token = await readToken();
  if (!token) return 0;
  try {
    const sb = adminClient();
    const { data: cart } = await sb
      .from('carts')
      .select('id')
      .eq('token_hash', sha256(token))
      .maybeSingle()
      .overrideTypes<{ id: string } | null>();
    if (!cart) return 0;
    const { data } = await sb
      .from('cart_items')
      .select('qty')
      .eq('cart_id', cart.id)
      .overrideTypes<{ qty: number }[]>();
    return (data ?? []).reduce((s, r) => s + r.qty, 0);
  } catch {
    return 0;
  }
}
