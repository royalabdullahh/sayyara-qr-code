import { getTranslations, getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, Play, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TagSticker } from '@/components/brand/tag-sticker';
import { Skyline } from '@/components/brand/skyline';
import { WindscreenScene } from '@/components/brand/windscreen-scene';
import { RoadTraffic } from '@/components/brand/road-traffic';

export async function Hero() {
  const t = await getTranslations('hero');
  const tt = await getTranslations('trust');
  const locale = (await getLocale()) as 'ar' | 'en';

  return (
    <section
      /* The header measures this to know when it has left the dark area. */
      data-dark-hero
      className="relative isolate overflow-hidden bg-navy-950 text-white"
    >
      {/* Layered night sky: a cool wash, a warm horizon, and a gold bloom
          behind the car so the subject separates from the background. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(120%_90%_at_72%_8%,#1d3a63_0%,#102342_42%,#070f1d_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-3/5 bg-[linear-gradient(to_top,rgb(245_212_88_/_0.16),rgb(29_156_156_/_0.05)_45%,transparent_75%)]"
      />
      <div
        aria-hidden
        className="absolute end-[8%] top-[18%] size-[34rem] rounded-full bg-[radial-gradient(circle,rgb(245_212_88_/_0.18),transparent_65%)] blur-3xl"
      />
      <div
        aria-hidden
        className="absolute start-[-6%] top-[40%] size-[26rem] rounded-full bg-[radial-gradient(circle,rgb(47_93_150_/_0.35),transparent_65%)] blur-3xl"
      />
      {/* Traffic on little roads, between the wash and the skyline, so the
          city reads as alive rather than as a flat backdrop. */}
      <RoadTraffic className="pointer-events-none absolute inset-0 h-full w-full" />

      {/*
       * A scrim over the roads, heaviest where the headline sits.
       *
       * The network has to be clearly visible — it is the point — but text
       * on top of dashed asphalt is unreadable, and contrast is not
       * negotiable. This dims it behind the copy and leaves it bright on
       * the far side.
       */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(7_15_29_/_0.88)_0%,rgb(7_15_29_/_0.72)_38%,rgb(7_15_29_/_0.25)_70%,transparent_100%)] rtl:bg-[linear-gradient(to_left,rgb(7_15_29_/_0.88)_0%,rgb(7_15_29_/_0.72)_38%,rgb(7_15_29_/_0.25)_70%,transparent_100%)]"
      />

      <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] w-full text-navy-950/80" />

      <div className="container-site relative grid items-center gap-10 pb-20 pt-32 md:gap-12 md:pb-28 md:pt-40 lg:grid-cols-[1.05fr_0.95fr] lg:pb-32 lg:pt-44">
        <div className="max-w-xl">
          {/* Eyebrow pill */}
          <span className="glass-dark inline-flex animate-[rise_0.6s_var(--ease-out-soft)_both] items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-semibold text-white/90">
            <Sparkles className="size-3.5 text-gold-400" aria-hidden />
            {locale === 'ar'
              ? 'بدون تطبيق. بدون رقم. امسح فقط.'
              : 'No app. No number shared. Just scan.'}
          </span>

          <h1
            style={{ animationDelay: '80ms' }}
            className="mt-5 animate-[rise_0.7s_var(--ease-out-soft)_both] text-[36px] font-extrabold leading-[1.08] md:text-[52px] lg:text-[58px]"
          >
            <span className="block">{t('titleLine1')}</span>
            <span className="text-gradient mt-1 block">{t('titleLine2')}</span>
          </h1>

          <p
            style={{ animationDelay: '160ms' }}
            className="mt-5 max-w-md animate-[rise_0.7s_var(--ease-out-soft)_both] text-[17px] leading-relaxed text-white/70 md:text-[18px]"
          >
            {t('subtitle')}
          </p>

          <div
            style={{ animationDelay: '240ms' }}
            className="mt-9 flex animate-[rise_0.7s_var(--ease-out-soft)_both] flex-wrap items-center gap-x-5 gap-y-3"
          >
            {/* A halo that breathes behind the main action, so the eye
                lands on it before anything else on the hero. */}
            <span className="relative inline-flex">
              <span
                aria-hidden
                className="pointer-events-none absolute -inset-2 rounded-full bg-gold-500/30 blur-xl motion-safe:animate-[breathe_5s_ease-in-out_infinite]"
              />
            <Button asChild size="lg" className="relative shadow-[var(--shadow-gold)]">
              <Link href="/shop">
                <span>{t('primaryCta')}</span>
                <ArrowRight className="flip-rtl size-5" aria-hidden />
              </Link>
            </Button>
            </span>

            <Link
              href="/demo"
              className="group inline-flex items-center gap-3 rounded-full py-2 pe-3 ps-1 text-[15px] font-semibold text-white transition-colors hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              <span className="relative grid size-11 place-items-center rounded-full border border-white/25 transition-colors group-hover:border-gold-400">
                <span
                  aria-hidden
                  className="absolute inset-0 animate-[pulse-ring_2.4s_ease-out_infinite] rounded-full border border-gold-400/50"
                />
                <Play className="flip-rtl size-4 fill-current ps-0.5" aria-hidden />
              </span>
              {t('secondaryCta')}
            </Link>
          </div>

          {/* Three facts, as glass chips rather than plain text */}
          <ul
            style={{ animationDelay: '320ms' }}
            className="mt-10 flex animate-[rise_0.7s_var(--ease-out-soft)_both] flex-wrap gap-2.5"
          >
            {[
              { Icon: ShieldCheck, label: tt('privacy') },
              { Icon: Zap, label: tt('noApp') },
              { Icon: Sparkles, label: tt('instant') },
            ].map(({ Icon, label }) => (
              <li
                key={label}
                className="glass-dark inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold text-white/85"
              >
                <Icon className="size-4 text-gold-400" aria-hidden />
                {label}
              </li>
            ))}
          </ul>
        </div>

        {/* The car, with the tag on the windscreen */}
        <div
          style={{ animationDelay: '200ms' }}
          className="relative mx-auto w-full max-w-[440px] animate-[rise_0.9s_var(--ease-out-soft)_both] px-4 lg:max-w-[520px] lg:px-0"
        >
          <div className="relative animate-[float_7s_ease-in-out_infinite]">
            <WindscreenScene className="w-full drop-shadow-[0_30px_60px_rgb(0_0_0_/_0.45)]" />
            <TagSticker
              className="absolute end-[26%] top-[14%] w-[19%] max-w-[96px] rotate-[-4deg] drop-shadow-[0_12px_26px_rgb(0_0_0_/_0.55)]"
              label={t('imageAlt')}
            />
          </div>

          {/* A live scan notification, floating off the car */}
          <div className="glass-dark absolute -start-2 bottom-[18%] hidden animate-[float_6s_ease-in-out_infinite_0.8s] items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:flex">
            <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-gold-500">
              <span
                aria-hidden
                className="absolute inset-0 animate-[pulse-ring_2.4s_ease-out_infinite] rounded-full bg-gold-400/60"
              />
              <ShieldCheck className="size-4 text-navy-900" aria-hidden />
            </span>
            <span className="text-[12px] font-semibold leading-tight text-white/90">
              {locale === 'ar' ? 'وصل تنبيه جديد' : 'New alert received'}
              <span className="block text-[11px] font-normal text-white/55">
                {locale === 'ar' ? 'بدون كشف رقمك' : 'Your number stayed private'}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Soft fade into the page below, instead of a hard edge */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-16 bg-[linear-gradient(to_top,rgb(253_250_244_/_0.85),transparent)]"
      />
    </section>
  );
}
