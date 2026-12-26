import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TagSticker } from '@/components/brand/tag-sticker';
import { Skyline } from '@/components/brand/skyline';

export async function Hero() {
  const t = await getTranslations('hero');

  return (
    <section className="relative overflow-hidden bg-navy-900 text-white">
      {/* Night-sky wash behind the skyline */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(120%_90%_at_75%_15%,#1e3a6b_0%,#12203a_45%,#0a1526_100%)]"
      />
      {/* Warm city glow on the horizon */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(to_top,rgb(245_212_88_/_0.10),transparent_70%)]"
      />
      <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] w-full text-navy-950/70" />

      <div className="container-site relative grid items-center gap-10 py-16 md:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6 lg:py-28">
        <div className="max-w-xl">
          <h1 className="text-[34px] leading-[1.08] font-extrabold md:text-[52px] lg:text-[56px]">
            <span className="block">{t('titleLine1')}</span>
            <span className="mt-1 block text-gold-500">{t('titleLine2')}</span>
          </h1>

          <p className="mt-5 text-[17px] leading-relaxed text-white/75 md:text-lg">
            {t('subtitle')}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3 md:gap-4">
            <Button asChild size="lg">
              <Link href="/shop">
                <span>{t('primaryCta')}</span>
                <ArrowRight className="flip-rtl size-5" aria-hidden />
              </Link>
            </Button>

            <Button asChild variant="onDark" size="lg">
              <Link href="/demo">
                <span className="grid size-7 place-items-center rounded-full bg-white/15">
                  <Play className="flip-rtl size-3.5 fill-current" aria-hidden />
                </span>
                {t('secondaryCta')}
              </Link>
            </Button>
          </div>
        </div>

        {/* The windscreen, with the tag on the glass */}
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="relative aspect-[4/3.4] w-full">
            {/* glass pane */}
            <div
              aria-hidden
              className="absolute inset-x-2 top-4 bottom-10 rounded-[28px] border border-white/15 bg-[linear-gradient(145deg,rgb(255_255_255_/_0.13),rgb(255_255_255_/_0.03)_45%,rgb(255_255_255_/_0.09))] backdrop-blur-[2px]"
            />
            {/* reflection streak */}
            <div
              aria-hidden
              className="absolute -top-2 start-6 h-[130%] w-20 -rotate-[20deg] rounded-full bg-white/[0.07] blur-xl"
            />
            {/* bonnet */}
            <div
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-16 rounded-t-[40px] bg-[linear-gradient(to_bottom,#1b2b48,#0d1829)] shadow-[0_-8px_30px_-10px_rgb(0_0_0_/_0.6)]"
            />
            {/* wiper */}
            <div
              aria-hidden
              className="absolute bottom-12 start-8 end-16 h-[3px] rotate-[3deg] rounded-full bg-navy-950/80"
            />

            <TagSticker
              className="absolute end-6 top-1/2 w-[46%] max-w-[210px] -translate-y-1/2 rotate-[-4deg] drop-shadow-[0_18px_40px_rgb(0_0_0_/_0.45)]"
              label={t('imageAlt')}
            />
          </div>
        </div>
      </div>

      {/* Gold wedge, as in the reference art */}
      <div
        aria-hidden
        className="absolute bottom-0 end-0 h-10 w-1/3 bg-gold-500 [clip-path:polygon(18%_100%,100%_0,100%_100%)]"
      />
    </section>
  );
}
