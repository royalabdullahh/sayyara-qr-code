import 'server-only';
import { cookies } from 'next/headers';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';
import { sha256 } from '@/lib/utils/crypto';

/**
 * Joins the cart someone filled as a guest to the account they just signed
 * into.
 *
 * carts has a unique index on user_id, so the account may already own one
 * from an earlier device. The guest cart's lines are folded into it and the
 * guest row is dropped, rather than one of the two silently winning.
 *
 * Never throws: a failed merge must not stop someone signing in.
 */
export async function mergeGuestCart(userId: string): Promise<void> {
  if (!hasSupabase() || !hasServiceRole()) return;

  try {
    const jar = await cookies();
    const token = jar.get('sq_cart')?.value;
    if (!token) return;

    const db = adminClient();

    const { data: guest } = await db
      .from('carts')
      .select('id, discount_code')
      .eq('token_hash', sha256(token))
      .maybeSingle<{ id: string; discount_code: string | null }>();
    if (!guest) return;

    const { data: owned } = await db
      .from('carts')
      .select('id, discount_code')
      .eq('user_id', userId)
      .maybeSingle<{ id: string; discount_code: string | null }>();

    if (!owned) {
      // No account cart yet: the guest row simply becomes theirs, which
      // keeps the cart id stable for anything already referencing it.
      await db
        .from('carts')
        .update({ user_id: userId, token_hash: null })
        .eq('id', guest.id);
      return;
    }

    if (owned.id === guest.id) return;

    const { data: lines } = await db
      .from('cart_items')
      .select('variant_id, qty')
      .eq('cart_id', guest.id)
      .overrideTypes<{ variant_id: string; qty: number }[]>();

    for (const line of lines ?? []) {
      const { data: existing } = await db
        .from('cart_items')
        .select('qty')
        .eq('cart_id', owned.id)
        .eq('variant_id', line.variant_id)
        .maybeSingle<{ qty: number }>();

      // The same item in both carts means the person wanted it twice over
      // two sessions, not four of them: take the larger, do not add up.
      const qty = Math.max(existing?.qty ?? 0, line.qty);

      await db
        .from('cart_items')
        .upsert(
          { cart_id: owned.id, variant_id: line.variant_id, qty },
          { onConflict: 'cart_id,variant_id' },
        );
    }

    // A discount the guest typed is kept only if the account had none.
    if (guest.discount_code && !owned.discount_code) {
      await db
        .from('carts')
        .update({ discount_code: guest.discount_code })
        .eq('id', owned.id);
    }

    await db.from('carts').delete().eq('id', guest.id);
    jar.delete('sq_cart');
  } catch (e) {
    console.error('[account] cart merge failed', e);
  }
}
