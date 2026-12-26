import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TagSticker } from '@/components/brand/tag-sticker';
import { Skyline } from '@/components/brand/skyline';
import { WindscreenScene } from '@/components/brand/windscreen-scene';

export async function Hero() {
  const t = await getTranslations('hero');

  return (
    <section className="relative overflow-hidden bg-navy-900 text-white">
      {/* Night sky, warm at the horizon where the city glows */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(130%_100%_at_70%_10%,#24406f_0%,#132b4d_38%,#0a1526_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(to_top,rgb(245_212_88_/_0.13),transparent_65%)]"
      />
      <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] w-full text-navy-950/75" />

      <div className="container-site relative grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:py-24">
        <div className="max-w-xl">
          <h1 className="text-[34px] leading-[1.1] font-extrabold md:text-[48px] lg:text-[54px]">
            <span className="block">{t('titleLine1')}</span>
            <span className="mt-1 block text-gold-500">{t('titleLine2')}</span>
          </h1>

          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-white/75 md:text-[18px]">
            {t('subtitle')}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button asChild size="lg">
              <Link href="/shop">
                <span>{t('primaryCta')}</span>
                <ArrowRight className="flip-rtl size-5" aria-hidden />
              </Link>
            </Button>

            {/* Secondary reads as a quiet link with a play disc, so it
                never competes with the gold button beside it. */}
            <Link
              href="/demo"
              className="group inline-flex items-center gap-3 rounded-full py-2 ps-1 pe-3 text-[15px] font-semibold text-white transition-colors hover:text-gold-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              <span className="grid size-11 place-items-center rounded-full border border-white/25 transition-colors group-hover:border-gold-500">
                <Play className="flip-rtl size-4 fill-current ps-0.5" aria-hidden />
              </span>
              {t('secondaryCta')}
            </Link>
          </div>
        </div>

        {/* The car, with the tag on the windscreen */}
        <div className="relative mx-auto w-full max-w-[440px] px-4 lg:max-w-[520px] lg:px-0">
          <div className="relative">
            <WindscreenScene className="w-full" />
            {/* The tag sits on the glass, lower right as a driver would
                stick it so it does not block their view. */}
            <TagSticker
              className="absolute end-[26%] top-[14%] w-[19%] max-w-[96px] rotate-[-4deg] drop-shadow-[0_12px_26px_rgb(0_0_0_/_0.55)]"
              label={t('imageAlt')}
            />
          </div>
        </div>
      </div>

      {/* Gold wedge along the bottom edge, as in the reference */}
      <div
        aria-hidden
        className="absolute bottom-0 end-0 h-8 w-2/5 bg-gold-500 [clip-path:polygon(22%_100%,100%_0,100%_100%)]"
      />
    </section>
  );
}
