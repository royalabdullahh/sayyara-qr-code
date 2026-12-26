import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, Building2, Handshake } from 'lucide-react';
import { Section } from '@/components/ui/section';
import { Button } from '@/components/ui/button';

export async function BulkBlock() {
  const t = await getTranslations('bulk');

  return (
    <Section id="bulk">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-[22px] border border-line bg-surface/70 p-7 md:p-9">
          <Building2 className="size-8 text-navy-700" strokeWidth={2} aria-hidden />
          <div className="flex-1">
            <h2 className="text-[22px] font-extrabold leading-tight text-navy-900 md:text-[26px]">
              {t('title')}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{t('subtitle')}</p>
          </div>
          <Button asChild className="w-fit">
            <Link href="/bulk">
              <span>{t('cta')}</span>
              <ArrowRight className="flip-rtl size-4" aria-hidden />
            </Link>
          </Button>
        </div>

        <div className="flex flex-col gap-4 rounded-[22px] bg-navy-900 p-7 text-white md:p-9">
          <Handshake className="size-8 text-gold-500" strokeWidth={2} aria-hidden />
          <div className="flex-1">
            <h2 className="text-[22px] font-extrabold leading-tight md:text-[26px]">
              {t('partnerCta')}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-white/65">{t('subtitle')}</p>
          </div>
          <Button asChild variant="onDark" className="w-fit">
            <Link href="/partners">
              <span>{t('partnerCta')}</span>
              <ArrowRight className="flip-rtl size-4" aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </Section>
  );
}
