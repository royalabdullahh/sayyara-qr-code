import { getTranslations } from 'next-intl/server';
import { QrCode, MessageCircle, BellRing, CheckCircle2 } from 'lucide-react';
import { Section, SectionHeader } from '@/components/ui/section';

const STEPS = [
  { n: 1, Icon: QrCode },
  { n: 2, Icon: MessageCircle },
  { n: 3, Icon: BellRing },
  { n: 4, Icon: CheckCircle2 },
] as const;

export async function HowItWorks() {
  const t = await getTranslations('how');

  return (
    <Section id="how">
      <SectionHeader title={t('title')} subtitle={t('subtitle')} />

      {/* Desktop: a row with the connecting line behind the circles.
          Mobile: a vertical list, which reads far better on a phone. */}
      <ol className="relative mx-auto grid max-w-5xl gap-7 md:grid-cols-4 md:gap-5">
        <div
          aria-hidden
          className="absolute inset-x-[12.5%] top-[52px] hidden h-px bg-[repeating-linear-gradient(to_right,var(--color-line)_0_8px,transparent_8px_16px)] md:block"
        />

        {STEPS.map(({ n, Icon }) => (
          <li
            key={n}
            className="relative flex items-start gap-4 md:flex-col md:items-center md:gap-0 md:text-center"
          >
            <div className="relative shrink-0">
              <div className="grid size-[72px] place-items-center rounded-full bg-surface ring-8 ring-page md:size-[104px]">
                <Icon className="size-8 text-navy-700 md:size-10" strokeWidth={2} aria-hidden />
              </div>
              <span className="absolute -top-1 end-0 grid size-7 place-items-center rounded-full bg-gold-500 text-[13px] font-extrabold text-navy-900 md:start-0 md:end-auto">
                {n}
              </span>
            </div>

            <div className="pt-1 md:pt-5">
              <h3 className="text-[17px] font-bold text-navy-900">
                {t(`step${n}Title` as 'step1Title')}
              </h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted md:mx-auto md:max-w-[230px]">
                {t(`step${n}Body` as 'step1Body')}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
