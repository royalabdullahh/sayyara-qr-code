import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, Building2, Handshake } from 'lucide-react';
import { Section } from '@/components/ui/section';
import { Button } from '@/components/ui/button';

export async function BulkBlock() {
  const t = await getTranslations('bulk');

  return (
    <Section id="bulk" tone="page">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="ring-gradient flex flex-col gap-4 rounded-[26px] bg-gradient-to-br from-white to-surface p-7 transition-all duration-400 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] md:p-9">
          <span className="grid size-12 place-items-center rounded-2xl bg-navy-900/[0.06] text-navy-700">
            <Building2 className="size-6" strokeWidth={2} aria-hidden />
          </span>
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

        <div className="relative flex flex-col gap-4 overflow-hidden rounded-[26px] bg-[linear-gradient(135deg,#17304f,#0a1728)] p-7 text-white transition-all duration-400 hover:-translate-y-1 hover:shadow-[var(--shadow-float)] md:p-9">
          <span
            aria-hidden
            className="absolute -end-10 -top-10 size-40 rounded-full bg-[radial-gradient(circle,rgb(245_212_88_/_0.18),transparent_70%)] blur-2xl"
          />
          <Handshake className="relative size-8 text-gold-500" strokeWidth={2} aria-hidden />
          <div className="flex-1">
            <h2 className="text-[22px] font-extrabold leading-tight md:text-[26px]">
              {t('partnerCta')}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-white/75">{t('subtitle')}</p>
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
