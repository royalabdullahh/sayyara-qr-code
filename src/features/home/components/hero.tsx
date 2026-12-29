import { getTranslations, getLocale } from 'next-intl/server';
import Image from 'next/image';
import { Link } from '@/i18n/routing';
import { ArrowRight, Play, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RoadTraffic } from '@/components/brand/road-traffic';

/**
 * The hero.
 *
 * A light panel with a dot field and a diagonal sweep, as in the
 * reference: headline on the reading side, the car on the other, stats
 * along the bottom. Navy and gold rather than the reference's orange, so
 * it belongs to the rest of the site.
 *
 * The car is a photograph with its own background, so it sits inside a
 * shaped, masked frame rather than floating as a cut-out — a rectangular
 * photo dropped on a light panel would read as a mistake.
 */
export async function Hero() {
  const t = await getTranslations('hero');
  const locale = (await getLocale()) as 'ar' | 'en';
  const ar = locale === 'ar';

  const stats = [
    { value: '15', label: ar ? 'ثانية للتواصل' : 'Seconds to reach you' },
    { value: '5', label: ar ? 'أنواع ملصقات' : 'Tag types' },
    { value: '0', label: ar ? 'أرقام مكشوفة' : 'Numbers revealed' },
  ];

  return (
    <section className="relative isolate overflow-hidden bg-page">
      {/* The ground: light, with warm and cool blooms rather than flat grey. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(130%_100%_at_78%_6%,#ffffff_0%,#eef3fc_45%,#dfe8f7_100%)]"
      />
      <div
        aria-hidden
        className="absolute end-[-10%] top-[-18%] size-[46rem] rounded-full bg-[radial-gradient(circle,rgb(245_212_88_/_0.22),transparent_62%)] blur-3xl"
      />
      <div
        aria-hidden
        className="absolute start-[-14%] bottom-[-20%] size-[38rem] rounded-full bg-[radial-gradient(circle,rgb(107_92_231_/_0.16),transparent_62%)] blur-3xl"
      />

      {/*
       * The diagonal sweep with the dot field on it.
       *
       * Masked twice: the clip-path cuts the diagonal, and the gradient
       * mask fades the dots out so the field never ends on a visible line.
       */}
      <div aria-hidden className="sweep absolute inset-0">
        <div
          className="dot-field absolute inset-0 opacity-90"
          style={{
            WebkitMaskImage:
              'radial-gradient(120% 90% at 70% 40%, #000 0%, #000 42%, transparent 78%)',
            maskImage:
              'radial-gradient(120% 90% at 70% 40%, #000 0%, #000 42%, transparent 78%)',
          }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_0%,rgb(255_255_255_/_0.55)_38%,rgb(255_255_255_/_0.2)_100%)]" />
      </div>

      {/* Traffic, kept faint on a light ground so it reads as texture. */}
      <RoadTraffic className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.85]" />

      <div className="container-site relative grid items-center gap-10 pb-16 pt-32 md:pb-20 md:pt-40 lg:grid-cols-[1.02fr_0.98fr] lg:gap-6 lg:pb-24 lg:pt-44">
        {/* Copy */}
        <div className="max-w-xl">
          <span className="inline-flex animate-[rise_0.6s_var(--ease-out-soft)_both] items-center gap-2 rounded-full border border-line bg-white/70 px-4 py-1.5 text-[13px] font-semibold text-navy-800 backdrop-blur">
            <Sparkles className="size-3.5 text-gold-600" aria-hidden />
            {ar ? 'بدون تطبيق. بدون رقم. امسح فقط.' : 'No app. No number shared. Just scan.'}
          </span>

          <h1
            style={{ animationDelay: '80ms' }}
            className="mt-5 animate-[rise_0.7s_var(--ease-out-soft)_both] text-[38px] font-extrabold uppercase leading-[1.04] tracking-[-0.02em] text-navy-900 md:text-[56px] lg:text-[64px]"
          >
            <span className="block">{t('titleLine1')}</span>
            <span className="block text-gold-600">{t('titleLine2')}</span>
          </h1>

          <p
            style={{ animationDelay: '160ms' }}
            className="mt-5 max-w-md animate-[rise_0.7s_var(--ease-out-soft)_both] text-[16px] leading-relaxed text-ink-muted md:text-[17px]"
          >
            {t('subtitle')}
          </p>

          <div
            style={{ animationDelay: '240ms' }}
            className="mt-8 flex animate-[rise_0.7s_var(--ease-out-soft)_both] flex-wrap items-center gap-4"
          >
            {/* Square, like the reference's "FIND YOUR EV". */}
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="rounded-none px-10 uppercase tracking-wide"
            >
              <Link href="/shop">
                <span>{t('primaryCta')}</span>
                <ArrowRight className="flip-rtl size-5" aria-hidden />
              </Link>
            </Button>

            <Link
              href="/demo"
              className="group flex items-center gap-3 text-[15px] font-semibold text-navy-800"
            >
              <span className="relative grid size-11 place-items-center rounded-full border border-navy-900/25 transition-colors group-hover:border-navy-900/60">
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full border border-navy-900/15 motion-safe:animate-[pulse-ring_2.4s_ease-out_infinite]"
                />
                <Play className="flip-rtl size-4 fill-navy-900 text-navy-900" aria-hidden />
              </span>
              {t('secondaryCta')}
            </Link>
          </div>
        </div>

        {/* The car */}
        <div
          style={{ animationDelay: '200ms' }}
          className="relative animate-[rise_0.9s_var(--ease-out-soft)_both]"
        >
          <CarPanel locale={locale} alt={t('imageAlt')} />
        </div>
      </div>

      {/* Stats, along the bottom as in the reference. */}
      <div className="container-site relative pb-14 md:pb-20">
        <dl className="flex flex-wrap items-start gap-x-10 gap-y-6 border-t border-line pt-7 sm:gap-x-16">
          {stats.map((s, i) => (
            <div
              key={s.label}
              style={{ animationDelay: `${320 + i * 70}ms` }}
              className="animate-[rise_0.7s_var(--ease-out-soft)_both]"
            >
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="numeric block text-[34px] font-extrabold leading-none text-navy-900 md:text-[40px]">
                  {s.value}
                </span>
                <span className="mt-2 block text-[13px] font-medium uppercase tracking-wide text-ink-muted">
                  {s.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/**
 * The car photograph, in a shaped frame with the tag called out on it.
 *
 * The photo carries its own dark background, so it is framed rather than
 * floated: a rectangular picture dropped straight onto the light panel
 * would look unfinished. The frame's own edge fades into the page, which
 * is what the reference achieves with a cut-out.
 */
function CarPanel({ locale, alt }: { locale: 'ar' | 'en'; alt: string }) {
  const ar = locale === 'ar';

  return (
    <div className="relative mx-auto w-full max-w-[34rem]">
      {/* A soft pool under the car, so it is standing rather than floating. */}
      <div
        aria-hidden
        className="absolute inset-x-[12%] bottom-[8%] h-10 rounded-[50%] bg-navy-900/20 blur-2xl"
      />

      {/*
       * The car, tilted so its bonnet turns towards the headline.
       *
       * The photo is cut out, and its windscreen glass came away with the
       * background — which is what lets the tag sit BEHIND the car and
       * read as being inside the screen rather than stuck on top of it.
       */}
      {/*
       * The car, tilted so its bonnet turns towards the headline.
       *
       * The photo is cut out and its windscreen glass came away with the
       * background, so a tag placed behind the car shows THROUGH the
       * glass rather than sitting on top of it.
       *
       * The image comes first and the tag second: the wrapper takes its
       * height from the image, and an absolutely-positioned child placed
       * before it would resolve against a box that has no height yet.
       */}
      <div className="relative rotate-[-6deg] rtl:rotate-[6deg]">
        <Image
          src="/hero/car-tag.png"
          alt={alt}
          width={377}
          height={247}
          priority
          sizes="(max-width: 1024px) 85vw, 34rem"
          // h-auto, or the width-only class keeps the intrinsic height and
          // the image is stretched past its aspect ratio.
          className="h-auto w-full drop-shadow-[0_30px_50px_rgb(11_26_46_/_0.28)]"
        />

        {/* The tag, in the windscreen. Behind the car in the stack. */}
        <div
          className="absolute start-[37%] top-[9%] -z-10 w-[13%] rotate-[4deg] rounded-[4px] bg-white p-[2px] shadow-[0_4px_12px_-4px_rgb(11_26_46_/_0.5)]"
        >
          <span className="block text-center text-[5px] font-extrabold leading-tight tracking-[0.06em] text-navy-900">
            SAYYARA<span className="text-gold-600">QR</span>
          </span>
          <TagQr className="mt-[2px] w-full" />
        </div>
      </div>

      {/* The chip, as in the reference. */}
      <div className="glass absolute bottom-[4%] end-0 flex items-center gap-3 rounded-[14px] px-4 py-3">
        <span>
          <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            {ar ? 'ملصق السيارة' : 'Car tag'}
          </span>
          <span className="mt-0.5 block text-[15px] font-bold text-navy-900">
            {ar ? 'جاهز خلال دقيقة' : 'Ready in a minute'}
          </span>
        </span>
        <ArrowRight className="flip-rtl size-4 text-navy-700" aria-hidden />
      </div>
    </div>
  );
}

/** A decorative QR. Not scannable, and not pretending to be. */
function TagQr({ className }: { className?: string }) {
  const cells = [
    0x1ffb, 0x1043, 0x175b, 0x1753, 0x175b, 0x1043, 0x1ffb, 0x0000, 0x0d6e,
    0x1b35, 0x06da, 0x1ffb, 0x1043, 0x175b, 0x1753,
  ];

  return (
    <svg viewBox="0 0 15 15" className={className} aria-hidden focusable="false">
      <rect width="15" height="15" fill="#fff" />
      {cells.flatMap((row, y) =>
        Array.from({ length: 13 }, (_, x) =>
          (row >> x) & 1 ? (
            <rect key={`${x}-${y}`} x={x + 1} y={y} width="1" height="1" fill="#0b1a2e" />
          ) : null,
        ),
      )}
    </svg>
  );
}
