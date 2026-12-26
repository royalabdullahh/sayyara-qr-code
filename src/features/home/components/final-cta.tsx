import { getTranslations, getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/ui/reveal';
import { TagSticker } from '@/components/brand/tag-sticker';

export async function FinalCta() {
  const t = await getTranslations('finalCta');
  const locale = (await getLocale()) as 'ar' | 'en';

  return (
    // A clear gap below, so the CTA never collides with the footer.
    <section className="section pb-24 md:pb-32">
      <div className="container-site">
        <Reveal>
          <div className="ring-gradient relative overflow-hidden rounded-[34px] px-7 py-12 md:px-14 md:py-16">
            {/* Warm gold ground with depth, rather than one flat fill */}
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(115deg,var(--color-gold-400),var(--color-gold-500)_45%,var(--color-gold-300))]"
            />
            <div
              aria-hidden
              className="absolute -end-16 -top-16 size-72 rounded-full bg-white/25 blur-3xl"
            />
            <div
              aria-hidden
              className="absolute -bottom-20 start-1/4 size-64 rounded-full bg-navy-900/10 blur-3xl"
            />

            <div className="relative grid items-center gap-10 md:grid-cols-[1.4fr_1fr]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-navy-900/10 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-navy-900/70">
                  <Sparkles className="size-3.5" aria-hidden />
                  {locale === 'ar' ? 'ابدأ اليوم' : 'Start today'}
                </span>

                <h2 className="mt-4 text-[30px] leading-tight text-navy-900 md:text-[42px]">
                  {t('title')}
                </h2>
                <p className="mt-3 text-[16px] font-medium text-navy-900/70 md:text-[17px]">
                  {t('subtitle')}
                </p>

                <Button
                  asChild
                  variant="secondary"
                  size="lg"
                  className="mt-8 shadow-[0_14px_36px_-10px_rgb(11_26_46_/_0.55)]"
                >
                  <Link href="/shop">
                    <span>{t('cta')}</span>
                    <ArrowRight className="flip-rtl size-5" aria-hidden />
                  </Link>
                </Button>
              </div>

              <div className="relative hidden justify-self-center py-4 md:block">
                <TagSticker
                  className="w-40 rotate-[8deg] animate-[float_6s_ease-in-out_infinite]"
                  label=""
                />
                <svg
                  viewBox="0 0 60 60"
                  className="absolute -start-8 top-3 size-16 text-navy-900/70"
                  aria-hidden
                >
                  <g stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
                    <path d="M50 12 L30 20" />
                    <path d="M52 30 L34 32" />
                    <path d="M50 48 L32 42" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
