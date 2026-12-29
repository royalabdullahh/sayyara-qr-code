import { getTranslations, getLocale } from 'next-intl/server';
import { Star } from 'lucide-react';
import { RevealStagger } from '@/components/ui/reveal';
import { Section, SectionHeader } from '@/components/ui/section';
import { Badge } from '@/components/ui/badge';
import { getReviews } from '@/lib/data/catalogue';
import { cn } from '@/lib/utils/cn';

/**
 * Hidden completely when no review has been approved. Inventing
 * testimonials for a shop that has not sold anything would be a lie
 * printed on the homepage.
 */
export async function Reviews() {
  const t = await getTranslations('reviews');
  const locale = (await getLocale()) as 'ar' | 'en';
  const reviews = await getReviews();

  if (!reviews.length) return null;

  return (
    <Section id="reviews" tone="band">
      <SectionHeader
        eyebrow={locale === 'ar' ? 'آراء' : 'Reviews'}
        title={t('title')}
        subtitle={t('subtitle')}
      />

      <RevealStagger as="ul" className="grid gap-4 md:grid-cols-3">
        {reviews.slice(0, 6).map((r) => (
          <li
            key={r.id}
            className="ring-gradient rounded-[22px] bg-gradient-to-br from-white to-surface/40 p-6 transition-all duration-400 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
          >
            <div className="flex items-center gap-0.5" aria-label={`${r.rating} / 5`}>
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  className={cn(
                    'size-4',
                    i < r.rating ? 'fill-gold-500 text-gold-500' : 'text-line',
                  )}
                  aria-hidden
                />
              ))}
            </div>
            {r.body ? (
              <blockquote className="mt-3 text-[15px] leading-relaxed text-navy-800">
                “{r.body}”
              </blockquote>
            ) : null}
            <footer className="mt-4 flex items-center justify-between gap-2">
              <cite className="text-[13px] font-bold not-italic text-navy-900">
                {r.display_name}
              </cite>
              <Badge tone="success" className="text-[11px]">
                {t('verified')}
              </Badge>
            </footer>
          </li>
        ))}
      </RevealStagger>
    </Section>
  );
}
