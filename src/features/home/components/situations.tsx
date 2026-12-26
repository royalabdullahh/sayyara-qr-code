import { getTranslations, getLocale } from 'next-intl/server';
import { Icon } from '@/components/ui/icon';
import { Reveal } from '@/components/ui/reveal';
import { getContactReasons } from '@/lib/data/catalogue';

/** A rotating palette, so neighbouring tiles never share a colour. */
const TINTS = [
  { bg: 'from-[#eef3fc] to-white', chip: 'bg-navy-500/10 text-navy-600', glow: 'rgb(47 93 150 / 0.18)' },
  { bg: 'from-[#fdf6e4] to-white', chip: 'bg-gold-500/20 text-gold-700', glow: 'rgb(245 212 88 / 0.3)' },
  { bg: 'from-[#eaf6f4] to-white', chip: 'bg-teal/10 text-teal', glow: 'rgb(29 156 156 / 0.18)' },
  { bg: 'from-[#f6eef0] to-white', chip: 'bg-danger/10 text-danger', glow: 'rgb(214 69 69 / 0.15)' },
];

/**
 * The everyday moments the tag solves, read straight from contact_reasons
 * so adding a reason in the admin adds it to the homepage too.
 */
export async function Situations() {
  const t = await getTranslations('situations');
  const locale = (await getLocale()) as 'ar' | 'en';
  const reasons = (await getContactReasons()).slice(0, 8);

  if (!reasons.length) return null;

  return (
    <section id="situations" className="section relative overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent,rgb(244_241_251_/_0.65),transparent)]"
      />

      <div className="container-site relative">
        <Reveal className="mx-auto mb-12 max-w-2xl text-center md:mb-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-ink-muted backdrop-blur">
            {locale === 'ar' ? 'الحالات' : 'Use cases'}
          </span>
          <h2 className="mt-4 text-[30px] leading-tight text-navy-900 md:text-[42px]">
            {t('title')}
          </h2>
          <p className="mt-3 text-[16px] text-ink-muted md:text-[17px]">{t('subtitle')}</p>
        </Reveal>

        <ul className="mx-auto grid max-w-5xl grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {reasons.map((r, i) => {
            const tint = TINTS[i % TINTS.length]!;
            return (
              <Reveal as="li" key={r.key} delay={i * 60}>
                <div
                  className={`ring-gradient group relative h-full overflow-hidden rounded-[22px] bg-gradient-to-br ${tint.bg} p-5 text-center transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[var(--shadow-lift)]`}
                >
                  {/* A soft bloom that warms on hover */}
                  <span
                    aria-hidden
                    style={{ background: `radial-gradient(circle, ${tint.glow}, transparent 70%)` }}
                    className="pointer-events-none absolute -top-10 start-1/2 size-32 -translate-x-1/2 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100 rtl:translate-x-1/2"
                  />
                  <span
                    className={`relative mx-auto grid size-12 place-items-center rounded-2xl ${tint.chip} transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6`}
                  >
                    <Icon name={r.icon} className="size-5" strokeWidth={2.2} />
                  </span>
                  <span className="relative mt-3 block text-[14px] font-bold leading-snug text-navy-900">
                    {r.label[locale]}
                  </span>
                </div>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
