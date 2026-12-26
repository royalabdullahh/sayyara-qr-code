import { getTranslations, getLocale } from 'next-intl/server';
import { ShieldCheck, Car, Handshake, Headphones } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/section';
import { Skyline } from '@/components/brand/skyline';

const POINTS = [
  { n: 1, Icon: ShieldCheck },
  { n: 2, Icon: Car },
  { n: 3, Icon: Handshake },
  { n: 4, Icon: Headphones },
] as const;

export async function WhyUs() {
  const t = await getTranslations('why');
  const locale = (await getLocale()) as 'ar' | 'en';

  return (
    <Section id="why" tone="band">
      <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-12">
        <div>
          <SectionHeader
            eyebrow={locale === 'ar' ? 'لماذا نحن' : 'Why us'}
            title={t('title')}
            align="start"
            className="mb-8 md:mb-10"
          />

          <ul className="grid gap-3 sm:grid-cols-2">
            {POINTS.map(({ n, Icon }) => (
              <li
                key={n}
                className="ring-gradient group rounded-[20px] bg-gradient-to-br from-white to-surface/60 p-5 transition-all duration-400 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
              >
                <span className="grid size-11 place-items-center rounded-2xl bg-navy-900/[0.06] text-navy-700 transition-transform duration-400 group-hover:scale-110">
                  <Icon className="size-5" strokeWidth={2.2} aria-hidden />
                </span>
                <h3 className="mt-3 text-[15px] font-bold text-navy-900">
                  {t(`point${n}Title` as 'point1Title')}
                </h3>
                <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">
                  {t(`point${n}Body` as 'point1Body')}
                </p>
              </li>
            ))}
          </ul>
        </div>

        {/* "Drive with confidence" banner */}
        <div className="relative overflow-hidden rounded-[22px] bg-navy-900 p-7 text-white">
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(100%_80%_at_80%_20%,#1e3a6b,transparent_70%)]"
          />
          <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 text-navy-950/60" />

          <div className="relative">
            <p className="text-[26px] font-extrabold leading-tight md:text-[30px]">
              {t('bannerTitle')}
            </p>
            {/* gold underline flourish, as in the reference art */}
            <svg viewBox="0 0 160 14" className="mt-2 h-3 w-40" aria-hidden>
              <path
                d="M2 9c30-7 76-9 156-4"
                stroke="var(--color-gold-500)"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </div>

          <div className="relative mt-14 h-20">
            {/* a simple car silhouette on the road */}
            <svg viewBox="0 0 220 70" className="absolute bottom-0 w-full" aria-hidden>
              <path
                d="M14 54v5a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-3h166v3a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-6a9 9 0 0 0 3-6v-9a6 6 0 0 0-4-6l-5-13a9 9 0 0 0-8-6H58a9 9 0 0 0-8 6l-5 13a6 6 0 0 0-4 6v9a9 9 0 0 0 3 6Z"
                fill="#fff"
                opacity="0.9"
              />
              <path d="M56 26a4 4 0 0 1 4-3h92a4 4 0 0 1 4 3l4 10H52Z" fill="#1e3a6b" />
              <circle cx="58" cy="44" r="5" fill="#0C1B2F" />
              <circle cx="160" cy="44" r="5" fill="#0C1B2F" />
            </svg>
          </div>
        </div>
      </div>
    </Section>
  );
}
