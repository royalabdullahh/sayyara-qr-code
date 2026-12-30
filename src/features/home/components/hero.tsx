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
 * reference: headline on the reading side, the car on the other. Navy and gold rather than the reference's orange, so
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


  return (
    <section className="relative isolate overflow-hidden bg-page">
      {/* The ground: light, with warm and cool blooms rather than flat grey. */}
      <div
        aria-hidden
        // Built from the page colour, so the hero and the sections below
        // it are the same blue rather than two near-misses.
        className="absolute inset-0 bg-[radial-gradient(130%_100%_at_78%_6%,#f6fbff_0%,#e7f2fe_46%,#d7e8fa_100%)]"
      />
      <div
        aria-hidden
        className="absolute end-[-10%] top-[-18%] size-[46rem] rounded-full bg-[radial-gradient(circle,rgb(245_212_88_/_0.22),transparent_62%)] blur-3xl"
      />
      <div
        aria-hidden
        className="absolute start-[-14%] bottom-[-20%] size-[38rem] rounded-full bg-[radial-gradient(circle,rgb(107_92_231_/_0.16),transparent_62%)] blur-3xl"
      />

      {/* Traffic, kept faint on a light ground so it reads as texture. */}
      {/*
       * The traffic is masked away towards the foot, so no road runs
       * across the section's closing edge.
       */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 88%, transparent 100%)',
          maskImage: 'linear-gradient(to bottom, #000 0%, #000 88%, transparent 100%)',
        }}
      >
        {/* Two views of the same network: a wide one, and a zoomed one
            for phones where the wide view crops down to a single road. */}
        <RoadTraffic compact className="h-full w-full opacity-[0.85] lg:hidden" />
        <RoadTraffic className="hidden h-full w-full opacity-[0.85] lg:block" />
      </div>

      {/*
       * The hero's top padding clears the fixed header; its foot matches
       * the `section` utility (4.5rem, 7rem from md) so the gap to the
       * next section is the same as every other gap on the page.
       */}
      {/*
       * Nearly a full screen, but not quite.
       *
       * min-h-[88svh] leaves the next section peeking over the fold, so
       * the page reads as having more below it. svh rather than vh
       * because a mobile browser's toolbar makes vh overflow.
       */}
      <div className="container-site relative grid items-center gap-10 pb-[4.5rem] pt-32 md:pb-28 md:pt-40 lg:min-h-[88svh] lg:grid-cols-[1.02fr_0.98fr] lg:gap-6 lg:pt-44">
        {/* Copy */}
        <div className="max-w-xl">
          <span className="inline-flex animate-[rise_0.6s_var(--ease-out-soft)_both] items-center gap-2 rounded-full border border-line bg-white/70 px-4 py-1.5 text-[13px] font-semibold text-navy-800 backdrop-blur">
            <Sparkles className="size-3.5 text-gold-600" aria-hidden />
            {ar ? 'بدون تطبيق. بدون رقم. امسح فقط.' : 'No app. No number shared. Just scan.'}
          </span>

          <h1
            style={{ animationDelay: '80ms' }}
            className="mt-5 animate-[rise_0.7s_var(--ease-out-soft)_both] text-[30px] font-extrabold uppercase leading-[1.06] tracking-[-0.02em] text-navy-900 min-[400px]:text-[36px] sm:text-[44px] md:text-[56px] lg:text-[62px]"
          >
            <span className="block">{t('titleLine1')}</span>
            <span className="block text-gold-600">{t('titleLine2')}</span>
          </h1>

          <p
            style={{ animationDelay: '160ms' }}
            className="mt-4 max-w-md animate-[rise_0.7s_var(--ease-out-soft)_both] text-[15px] leading-relaxed text-ink-muted sm:mt-5 sm:text-[16px] md:text-[17px]"
          >
            {t('subtitle')}
          </p>

          <div
            style={{ animationDelay: '240ms' }}
            className="mt-7 flex animate-[rise_0.7s_var(--ease-out-soft)_both] flex-col items-stretch gap-3 min-[400px]:flex-row min-[400px]:items-center min-[400px]:gap-4 sm:mt-8"
          >
            {/* Square, like the reference's "FIND YOUR EV". */}
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="w-full justify-center rounded-none px-6 uppercase tracking-wide min-[400px]:w-auto min-[400px]:px-10"
            >
              <Link href="/shop">
                <span>{t('primaryCta')}</span>
                <ArrowRight className="flip-rtl size-5" aria-hidden />
              </Link>
            </Button>

            <Link
              href="/demo"
              className="group flex items-center justify-center gap-3 text-[15px] font-semibold text-navy-800 min-[400px]:justify-start"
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


      {/*
       * The scroll cue.
       *
       * A link to the next section rather than decoration, so a keyboard
       * reaches it too. The dot stops falling under reduced motion.
       */}
      <a
        href="#products"
        aria-label={ar ? 'انتقل لأسفل' : 'Scroll down'}
        className="absolute inset-x-0 bottom-8 z-10 mx-auto hidden w-11 justify-center text-navy-700/50 transition-colors hover:text-navy-900 lg:flex"
      >
        <span className="grid h-9 w-[1.35rem] place-items-start rounded-full border border-current pt-1.5">
          <span
            aria-hidden
            className="mx-auto block size-1 rounded-full bg-current motion-safe:animate-[scroll-hint_1.8s_ease-in-out_infinite]"
          />
        </span>
      </a>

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

  // Narrower on a phone: at full width the car crowded the copy and left
  // no air above the next section.
  return (
    <div className="relative mx-auto w-[72%] max-w-[38rem] sm:w-[62%] lg:w-full">
      {/* A soft pool under the car, so it is standing rather than floating. */}
      <div
        aria-hidden
        className="absolute inset-x-[10%] bottom-[10%] h-12 rounded-[50%] bg-navy-900/18 blur-2xl"
      />

      {/*
       * The car already carries its tag on the windscreen and arrives with
       * a transparent background, so nothing is overlaid on it — the
       * photograph is the product shot.
       */}
      <Image
        src="/hero/car-dark.png"
        alt={alt}
        width={1398}
        height={819}
        priority
        sizes="(max-width: 1024px) 92vw, 38rem"
        className="relative h-auto w-full drop-shadow-[0_34px_54px_rgb(11_26_46_/_0.26)]"
      />

      {/* A quiet marker pointing at the tag in the photograph. */}
      <div className="glass absolute end-[2%] top-[22%] hidden items-center gap-2.5 rounded-[13px] px-3.5 py-2.5 sm:flex">
        <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-navy-900">
          <TagQr className="size-5" />
        </span>
        <span>
          <span className="block text-[10px] font-bold uppercase tracking-[0.13em] text-ink-muted">
            {ar ? 'على الزجاج' : 'On the glass'}
          </span>
          <span className="mt-0.5 block text-[13px] font-bold text-navy-900">
            {ar ? 'جاهز خلال دقيقة' : 'Ready in a minute'}
          </span>
        </span>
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
