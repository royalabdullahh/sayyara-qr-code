import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TagSticker } from '@/components/brand/tag-sticker';

export async function FinalCta() {
  const t = await getTranslations('finalCta');

  return (
    <section className="section pb-0">
      <div className="container-site">
        <div className="relative overflow-hidden rounded-[26px] bg-gold-500 px-7 py-10 md:px-12 md:py-14">
          <div className="grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="text-[26px] leading-tight text-navy-900 md:text-[36px]">
                {t('title')}
              </h2>
              <p className="mt-2.5 text-[16px] font-medium text-navy-900/70">{t('subtitle')}</p>
              <Button asChild variant="secondary" size="lg" className="mt-7">
                <Link href="/shop">
                  <span>{t('cta')}</span>
                  <ArrowRight className="flip-rtl size-5" aria-hidden />
                </Link>
              </Button>
            </div>

            <div className="relative hidden justify-self-center md:block">
              <TagSticker className="w-40 rotate-[8deg]" label="" />
              {/* little impact marks, as in the reference art */}
              <svg
                viewBox="0 0 60 60"
                className="absolute -start-7 top-2 size-14 text-navy-900"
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
      </div>
    </section>
  );
}
