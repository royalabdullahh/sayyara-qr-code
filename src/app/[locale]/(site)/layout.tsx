import type { ReactNode } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { getCartCount } from '@/features/cart/cart-store';

export default async function SiteLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const cartCount = await getCartCount();

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <Header cartCount={cartCount} />
      {/* The header is fixed and floats over the hero. Inner pages add
          their own top padding; the homepage hero sits beneath it. */}
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
