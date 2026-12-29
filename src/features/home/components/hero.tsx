import { getTranslations, getLocale } from 'next-intl/server';
import Image from 'next/image';
import { Link } from '@/i18n/routing';
import { ArrowRight, Play, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * The hero.
 *
 * Built around the photograph: a real tag on a windscreen in Riyadh, with
 * the mud-brick walls and the Kingdom Centre behind it. The palette is
 * sampled from that photograph — sand, clay and bronze — so the panel
 * sits with the image instead of fighting it.
 *
 * It is the only warm part of the site. Everything below returns to navy
 * and gold, and the join is handled by the gradient at the foot.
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
    <section className="relative isolate overflow-hidden bg-sand-50">
      {/* The photograph, bled to the edge on the far side. */}
      <div aria-hidden className="absolute inset-y-0 end-0 w-full lg:w-[58%]">
        <Image
          src="/hero/riyadh-car.png"
          alt=""
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 58vw"
          className="object-cover object-[62%_center]"
        />

        {/*
         * Two scrims, not one.
         *
         * The first fades the photo into the panel on the reading side so
         * the headline has a quiet ground; the second lifts the whole
         * image slightly towards the sand tone so it belongs to the
         * palette rather than sitting on top of it.
         */}
        {/*
         * On a phone the photo is behind the text, so the scrim runs top
         * to bottom and is heavy where the copy sits. On a wide screen
         * the photo is beside the text instead, so it runs side to side.
         * A single side-to-side scrim left the Arabic headline sitting on
         * a sunlit windscreen, which was unreadable.
         */}
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--color-sand-50)_94%,transparent)_0%,color-mix(in_oklab,var(--color-sand-50)_80%,transparent)_52%,color-mix(in_oklab,var(--color-sand-50)_30%,transparent)_78%,transparent_100%)] lg:bg-[linear-gradient(to_right,var(--color-sand-50)_0%,color-mix(in_oklab,var(--color-sand-50)_92%,transparent)_18%,color-mix(in_oklab,var(--color-sand-50)_35%,transparent)_46%,transparent_72%)] lg:rtl:bg-[linear-gradient(to_left,var(--color-sand-50)_0%,color-mix(in_oklab,var(--color-sand-50)_92%,transparent)_18%,color-mix(in_oklab,var(--color-sand-50)_35%,transparent)_46%,transparent_72%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_oklab,var(--color-clay-900)_30%,transparent),transparent_38%)]" />
      </div>

      {/* Warm blooms on the panel side. */}
      <div
        aria-hidden
        className="absolute start-[-14%] top-[-10%] size-[42rem] rounded-full bg-[radial-gradient(circle,rgb(240_181_122_/_0.35),transparent_64%)] blur-3xl"
      />
      <div
        aria-hidden
        className="absolute start-[6%] bottom-[-18%] size-[32rem] rounded-full bg-[radial-gradient(circle,rgb(165_106_54_/_0.18),transparent_64%)] blur-3xl"
      />

      {/* The dot field, carried over from the reference. */}
      <div
        aria-hidden
        className="dot-field absolute inset-0 opacity-30"
        style={{
          WebkitMaskImage:
            'radial-gradient(90% 80% at 18% 45%, #000 0%, #000 38%, transparent 76%)',
          maskImage:
            'radial-gradient(90% 80% at 18% 45%, #000 0%, #000 38%, transparent 76%)',
        }}
      />

      <div className="container-site relative grid items-center gap-10 pb-10 pt-32 md:pt-40 lg:min-h-[44rem] lg:grid-cols-[1fr_0.92fr] lg:pb-14 lg:pt-44">
        <div className="max-w-xl">
          <span className="inline-flex animate-[rise_0.6s_var(--ease-out-soft)_both] items-center gap-2 rounded-full border border-sand-300/70 bg-sand-50/80 px-4 py-1.5 text-[13px] font-semibold text-clay-800 backdrop-blur">
            <Sparkles className="size-3.5 text-clay-600" aria-hidden />
            {ar ? 'بدون تطبيق. بدون رقم. امسح فقط.' : 'No app. No number shared. Just scan.'}
          </span>

          <h1
            style={{ animationDelay: '80ms' }}
            className="mt-5 animate-[rise_0.7s_var(--ease-out-soft)_both] text-[38px] font-extrabold uppercase leading-[1.04] tracking-[-0.02em] text-clay-900 md:text-[56px] lg:text-[62px]"
          >
            <span className="block">{t('titleLine1')}</span>
            <span className="block text-clay-600">{t('titleLine2')}</span>
          </h1>

          <p
            style={{ animationDelay: '160ms' }}
            className="mt-5 max-w-md animate-[rise_0.7s_var(--ease-out-soft)_both] text-[16px] leading-relaxed text-clay-800/80 md:text-[17px]"
          >
            {t('subtitle')}
          </p>

          <div
            style={{ animationDelay: '240ms' }}
            className="mt-8 flex animate-[rise_0.7s_var(--ease-out-soft)_both] flex-wrap items-center gap-4"
          >
            <Button
              asChild
              size="lg"
              className="rounded-none bg-clay-900 px-10 uppercase tracking-wide text-sand-50 shadow-[0_14px_34px_-12px_rgb(58_38_21_/_0.6)] hover:bg-clay-800"
            >
              <Link href="/shop">
                <span>{t('primaryCta')}</span>
                <ArrowRight className="flip-rtl size-5" aria-hidden />
              </Link>
            </Button>

            <Link
              href="/demo"
              className="group flex items-center gap-3 text-[15px] font-semibold text-clay-800"
            >
              <span className="relative grid size-11 place-items-center rounded-full border border-clay-700/30 transition-colors group-hover:border-clay-700/70">
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full border border-clay-700/20 motion-safe:animate-[pulse-ring_2.4s_ease-out_infinite]"
                />
                <Play className="flip-rtl size-4 fill-clay-800 text-clay-800" aria-hidden />
              </span>
              {t('secondaryCta')}
            </Link>
          </div>

          {/* The callout, pointing at the sticker in the photograph. */}
          <div
            style={{ animationDelay: '320ms' }}
            className="mt-10 inline-flex animate-[rise_0.7s_var(--ease-out-soft)_both] items-center gap-3 rounded-[16px] border border-sand-300/70 bg-sand-50/85 px-4 py-3 backdrop-blur"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-clay-900">
              <TagQr className="size-6" />
            </span>
            <span>
              <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-clay-700/80">
                {ar ? 'على الزجاج' : 'On the glass'}
              </span>
              <span className="mt-0.5 block text-[14px] font-bold text-clay-900">
                {ar ? 'امسح، وتواصل خلال ثوانٍ' : 'Scan, and reach them in seconds'}
              </span>
            </span>
          </div>
        </div>

        <div aria-hidden className="hidden lg:block" />
      </div>

      {/* Stats, along the foot. */}
      <div className="container-site relative pb-14 md:pb-20">
        <dl className="flex flex-wrap items-start gap-x-10 gap-y-6 border-t border-sand-300/60 pt-7 sm:gap-x-16">
          {stats.map((s, i) => (
            <div
              key={s.label}
              style={{ animationDelay: `${380 + i * 70}ms` }}
              className="animate-[rise_0.7s_var(--ease-out-soft)_both]"
            >
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="numeric block text-[34px] font-extrabold leading-none text-clay-900 md:text-[40px]">
                  {s.value}
                </span>
                <span className="mt-2 block text-[13px] font-medium uppercase tracking-wide text-clay-700/75">
                  {s.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* The join back to the cool palette the rest of the site uses. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-[linear-gradient(to_bottom,transparent,var(--color-page))]"
      />
    </section>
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
      {cells.flatMap((row, y) =>
        Array.from({ length: 13 }, (_, x) =>
          (row >> x) & 1 ? (
            <rect
              key={`${x}-${y}`}
              x={x + 1}
              y={y}
              width="1"
              height="1"
              fill="var(--color-sand-100)"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}
