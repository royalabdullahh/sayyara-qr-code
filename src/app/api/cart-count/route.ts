import { NextResponse } from 'next/server';
import { getCartCount } from '@/features/cart/cart-store';

export const dynamic = 'force-dynamic';

/** The header's badge. Kept out of the page so pages stay static. */
export async function GET() {
  const count = await getCartCount();
  return NextResponse.json({ count }, { headers: { 'cache-control': 'no-store' } });
}
