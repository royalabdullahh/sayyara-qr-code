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
      <RoadTraffic className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]" />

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
    <div className="relative mx-auto w-full max-w-[32rem]">
      <div className="ring-gradient relative overflow-hidden rounded-[28px] shadow-[var(--shadow-float)]">
        <Image
          src="/hero/car.png"
          alt={alt}
          width={500}
          height={750}
          priority
          sizes="(max-width: 1024px) 90vw, 32rem"
          className="h-[26rem] w-full object-cover object-center md:h-[32rem]"
        />

        {/* Ties the photo's own dark corners into the light page. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(11_26_46_/_0.55),transparent_42%)]"
        />

        {/*
         * The tag on the windscreen.
         *
         * Placed over the glass, with a leader line down to it, so it
         * reads as a sticker on this car rather than a badge on the photo.
         */}
        <div className="absolute start-[40%] top-[30%] w-[4.5rem] md:w-[5.25rem]">
          <div className="rotate-[-7deg] rounded-[10px] bg-white/95 p-2 shadow-[0_14px_34px_-10px_rgb(0_0_0_/_0.65)] ring-1 ring-white/60">
            <span className="mb-1 block text-center text-[7px] font-extrabold tracking-[0.1em] text-navy-900">
              SAYYARA<span className="text-gold-600">QR</span>
            </span>
            <TagQr className="w-full" />
            <span className="mt-1 block text-center text-[6px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              {ar ? 'امسح للتواصل' : 'Scan to contact'}
            </span>
          </div>
        </div>

        {/* The model chip, as in the reference. */}
        <div className="glass absolute bottom-5 start-5 flex items-center gap-3 rounded-[14px] px-4 py-3">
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
