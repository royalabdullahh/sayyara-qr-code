import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { CartView } from '@/features/cart/components/cart-view';
import { getCart } from '@/features/cart/cart-store';

// The cart is per-visitor, so it is never cached.
export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'cart' });
  return { title: t('title'), robots: { index: false } };
}

export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('cart');
  const cart = await getCart();

  return (
    <div className="section">
      <div className="container-site">
        <h1 className="mb-8 text-[28px] text-navy-900 md:text-[36px]">{t('title')}</h1>
        <CartView cart={cart} />
      </div>
    </div>
  );
}
