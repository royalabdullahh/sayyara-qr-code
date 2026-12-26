import { setRequestLocale, getLocale } from 'next-intl/server';
import type { ReactNode } from 'react';

import { Hero } from '@/features/home/components/hero';
import { TrustBar } from '@/features/home/components/trust-bar';
import { HowItWorks } from '@/features/home/components/how-it-works';
import { LiveDemo } from '@/features/home/components/live-demo';
import { Situations } from '@/features/home/components/situations';
import { PrivacyBlock } from '@/features/home/components/privacy';
import { Products } from '@/features/home/components/products';
import { Packs } from '@/features/home/components/packs';
import { DashboardPreview } from '@/features/home/components/dashboard-preview';
import { Reviews } from '@/features/home/components/reviews';
import { BulkBlock } from '@/features/home/components/bulk';
import { FaqBlock } from '@/features/home/components/faq';
import { FinalCta } from '@/features/home/components/final-cta';

import { getPageSections, getReasonsForType } from '@/lib/data/catalogue';
import type { I18nText } from '@/lib/supabase/types';

/** Rebuilt at most once a minute, so admin edits appear without a deploy. */
export const revalidate = 60;

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Order and visibility come from the database, so staff can reorder or
  // hide a section without a developer.
  const order = await getPageSections('home');

  // The demo needs the car reasons and the message each one sends.
  const carReasons = await getReasonsForType('car');
  const demoMessages: Record<string, I18nText> = Object.fromEntries(
    carReasons.map((r) => [r.key, r.message]),
  );

  const sections: Record<string, ReactNode> = {
    hero: <Hero key="hero" />,
    trust_bar: <TrustBar key="trust_bar" />,
    how_it_works: <HowItWorks key="how_it_works" />,
    live_demo: (
      <LiveDemo
        key="live_demo"
        reasons={carReasons.map((r) => ({ key: r.key, label: r.label, icon: r.icon }))}
        messages={demoMessages}
      />
    ),
    situations: <Situations key="situations" />,
    privacy: <PrivacyBlock key="privacy" />,
    products: <Products key="products" />,
    packs: <Packs key="packs" />,
    dashboard_preview: <DashboardPreview key="dashboard_preview" />,
    reviews: <Reviews key="reviews" />,
    bulk: <BulkBlock key="bulk" />,
    faq: <FaqBlock key="faq" />,
    final_cta: <FinalCta key="final_cta" />,
  };

  return <>{order.map((key) => sections[key]).filter(Boolean)}</>;
}
