import { getTranslations, getLocale } from 'next-intl/server';
import { Check, EyeOff, Lock, MoonStar, ShieldBan, MapPin } from 'lucide-react';
import { Reveal } from '@/components/ui/reveal';
import { TagSticker } from '@/components/brand/tag-sticker';

const POINT_ICONS = [EyeOff, MoonStar, ShieldBan, MapPin];

export async function PrivacyBlock() {
  const t = await getTranslations('privacy');
  const locale = (await getLocale()) as 'ar' | 'en';
  const points = ['point1', 'point2', 'point3', 'point4'] as const;

  return (
    <section
      id="privacy"
      className="section fade-down relative overflow-hidden bg-navy-950 text-white"
    >
      {/* Deep gradient ground with two coloured blooms */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(110%_80%_at_15%_0%,#17304f_0%,#0c1b30_45%,#060f1d_100%)]"
      />
      <div
        aria-hidden
        className="absolute -end-20 top-10 size-[30rem] rounded-full bg-[radial-gradient(circle,rgb(245_212_88_/_0.16),transparent_65%)] blur-3xl"
      />
      <div
        aria-hidden
        className="absolute -start-24 bottom-0 size-[26rem] rounded-full bg-[radial-gradient(circle,rgb(29_156_156_/_0.18),transparent_65%)] blur-3xl"
      />

      <div className="container-site relative grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <span className="glass-dark inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-bold text-gold-400">
            <Lock className="size-3.5" aria-hidden />
            {locale === 'ar' ? 'الخصوصية أولًا' : 'Privacy first'}
          </span>

          <h2 className="mt-5 text-[30px] leading-tight md:text-[40px]">{t('title')}</h2>
          <p className="mt-4 max-w-lg text-[16px] leading-relaxed text-white/70 md:text-[17px]">
            {t('body')}
          </p>

          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {points.map((p, i) => {
              const PointIcon = POINT_ICONS[i]!;
              return (
                <li
                  key={p}
                  className="glass-dark flex items-start gap-3 rounded-[18px] p-4 transition-colors duration-300 hover:bg-white/[0.14]"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-400">
                    <PointIcon className="size-4" strokeWidth={2.2} aria-hidden />
                  </span>
                  <span className="text-[14px] font-semibold leading-snug text-white/90">
                    {t(p)}
                  </span>
                </li>
              );
            })}
          </ul>
        </Reveal>

        {/* What a scanner sees, versus what stays hidden */}
        <Reveal delay={120} className="relative mx-auto w-full max-w-sm">
          <div className="glass-dark ring-gradient relative rounded-[30px] p-7">
            <TagSticker className="mx-auto w-40 animate-[float_7s_ease-in-out_infinite]" label="" />

            <div className="mt-7 space-y-2.5">
              {/* The hidden number */}
              <div className="flex items-center justify-between gap-3 rounded-[14px] border border-white/10 bg-white/[0.04] px-4 py-3">
                <span className="numeric text-[13px] font-semibold text-white/35 line-through decoration-danger/70 decoration-2">
                  +966 5X XXX XXXX
                </span>
                <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-danger/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#ff9b9b]">
                  <EyeOff className="size-3" aria-hidden />
                  {locale === 'ar' ? 'مخفي' : 'Hidden'}
                </span>
              </div>

              {/* What actually travels */}
              <div className="flex items-center justify-between gap-3 rounded-[14px] bg-gold-500 px-4 py-3 text-navy-900 shadow-[var(--shadow-gold)]">
                <span className="text-[13px] font-extrabold">SAYYARAQR</span>
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide">
                  {locale === 'ar' ? 'يوصل الرسالة' : 'Relays it'}
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                </span>
              </div>
            </div>

            <p className="mt-5 text-center text-[12px] text-white/45">
              {locale === 'ar'
                ? 'الماسح لا يرى رقمك في أي خطوة'
                : 'The scanner never sees your number at any step'}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
