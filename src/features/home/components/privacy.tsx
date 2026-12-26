import { getTranslations } from 'next-intl/server';
import { Check, Lock } from 'lucide-react';
import { Section } from '@/components/ui/section';
import { TagSticker } from '@/components/brand/tag-sticker';

export async function PrivacyBlock() {
  const t = await getTranslations('privacy');
  const points = ['point1', 'point2', 'point3', 'point4'] as const;

  return (
    <Section id="privacy">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-4 py-1.5 text-[13px] font-bold text-gold-500">
            <Lock className="size-3.5" aria-hidden />
            {t('title')}
          </span>

          <h2 className="mt-5 text-[26px] leading-tight text-navy-900 md:text-[34px]">
            {t('title')}
          </h2>
          <p className="mt-4 text-[16px] leading-relaxed text-ink-muted">{t('body')}</p>

          <ul className="mt-7 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-success/15">
                  <Check className="size-3 text-[#0f7a3d]" strokeWidth={3} aria-hidden />
                </span>
                <span className="text-[15px] font-medium text-navy-800">{t(p)}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* The tag, with the owner's details crossed through */}
        <div className="relative mx-auto w-full max-w-sm">
          <div className="rounded-[28px] bg-[linear-gradient(145deg,var(--color-surface),#fff)] p-8 ring-1 ring-line">
            <TagSticker className="mx-auto w-48" label="" />
            <div className="mt-6 space-y-2.5">
              <div className="flex items-center justify-between rounded-[12px] bg-white px-4 py-3 ring-1 ring-line">
                <span className="text-[13px] font-semibold text-ink-muted">+966 5X XXX XXXX</span>
                <span className="text-[11px] font-bold uppercase text-[#B23333]">
                  {t('point1')}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-[12px] bg-navy-900 px-4 py-3">
                <span className="text-[13px] font-semibold text-white">SAYYARAQR</span>
                <Check className="size-4 text-gold-500" strokeWidth={3} aria-hidden />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
