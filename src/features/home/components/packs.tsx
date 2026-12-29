import { getTranslations, getLocale } from 'next-intl/server';
import { RevealStagger } from '@/components/ui/reveal';
import { Section, SectionHeader } from '@/components/ui/section';
import { ProductCard } from '@/features/shop/components/product-card';
import { getProducts } from '@/lib/data/catalogue';

export async function Packs() {
  const t = await getTranslations('packs');
  const locale = (await getLocale()) as 'ar' | 'en';
  const packs = (await getProducts()).filter((p) => p.kind === 'bundle').slice(0, 4);

  // Hidden entirely when there are no packs, rather than left as an
  // empty heading.
  if (!packs.length) return null;

  return (
    <Section id="packs" tone="panel">
      <SectionHeader
        eyebrow={locale === 'ar' ? 'وفّر أكثر' : 'Save more'}
        title={t('title')}
        subtitle={t('subtitle')}
      />
      <RevealStagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {packs.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </RevealStagger>
    </Section>
  );
}
