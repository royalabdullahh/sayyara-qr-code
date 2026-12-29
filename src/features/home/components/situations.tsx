import { getTranslations, getLocale } from 'next-intl/server';
import { Icon } from '@/components/ui/icon';
import { Reveal, RevealStagger } from '@/components/ui/reveal';
import { getContactReasons } from '@/lib/data/catalogue';
import { cn } from '@/lib/utils/cn';

/**
 * Accent per position. The first tile is the hero of the grid and runs
 * dark; the rest alternate between blue, teal and gold so the block
 * reads as one composition rather than a row of identical boxes.
 */
const ACCENTS = [
  { ring: 'ring-navy-500/25', chip: 'bg-navy-500/12 text-navy-600', bloom: 'rgb(47 93 150 / 0.22)' },
  { ring: 'ring-teal/25', chip: 'bg-teal/12 text-teal', bloom: 'rgb(29 156 156 / 0.22)' },
  { ring: 'ring-gold-600/30', chip: 'bg-gold-500/22 text-gold-700', bloom: 'rgb(245 212 88 / 0.35)' },
  { ring: 'ring-navy-400/25', chip: 'bg-navy-400/14 text-navy-500', bloom: 'rgb(74 124 184 / 0.22)' },
];

/**
 * The everyday moments the tag solves, read straight from contact_reasons
 * so adding a reason in the admin adds it to the homepage too.
 *
 * Laid out as a bento grid: one wide feature tile, then a run of smaller
 * ones, so the block has a shape instead of being a uniform four-across.
 */
export async function Situations() {
  const t = await getTranslations('situations');
  const locale = (await getLocale()) as 'ar' | 'en';
  const reasons = (await getContactReasons()).slice(0, 7);
  // Feature tile + 6 small ones fills the bento grid with no gap.

  if (!reasons.length) return null;

  const [feature, ...others] = reasons;
  // Two explicit rows: 2 beside the feature, then 3 across.
  const column = others.slice(0, 2);
  const row = others.slice(2, 5);

  return (
    <section
      id="situations"
      className="section band-panel rule-soft relative overflow-hidden"
    >
      <div
        aria-hidden
        className="absolute -start-32 top-10 size-[34rem] rounded-full bg-[radial-gradient(circle,rgb(47_93_150_/_0.14),transparent_65%)] blur-3xl"
      />
      <div
        aria-hidden
        className="absolute -end-28 bottom-0 size-[30rem] rounded-full bg-[radial-gradient(circle,rgb(29_156_156_/_0.12),transparent_65%)] blur-3xl"
      />

      <div className="container-site relative">
        <Reveal className="mx-auto mb-12 max-w-2xl text-center md:mb-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-navy-600 backdrop-blur">
            {locale === 'ar' ? 'الحالات' : 'Use cases'}
          </span>
          <h2 className="mt-4 text-[30px] leading-tight text-navy-900 md:text-[42px]">
            {t('title')}
          </h2>
          <p className="mt-3 text-[16px] text-ink-muted md:text-[17px]">{t('subtitle')}</p>
        </Reveal>

        <div className="mx-auto max-w-5xl space-y-3 lg:space-y-4">
          {/* Top row: the dark feature tile beside two stacked tiles. */}
          <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr] lg:gap-4">
          {feature ? (
            <Reveal>
              <article className="group relative flex h-full min-h-[260px] flex-col justify-between overflow-hidden rounded-[26px] bg-[linear-gradient(145deg,#17304f,#0a1728)] p-7 text-white">
                <span
                  aria-hidden
                  className="absolute -end-16 -top-16 size-64 rounded-full bg-[radial-gradient(circle,rgb(245_212_88_/_0.22),transparent_68%)] blur-2xl transition-transform duration-700 group-hover:scale-125"
                />
                <span
                  aria-hidden
                  className="absolute -bottom-20 -start-10 size-56 rounded-full bg-[radial-gradient(circle,rgb(29_156_156_/_0.22),transparent_68%)] blur-2xl"
                />

                <div className="relative">
                  <span className="grid size-14 place-items-center rounded-2xl bg-gold-500/15 text-gold-400 transition-transform duration-500 group-hover:scale-110">
                    <Icon name={feature.icon} className="size-7" strokeWidth={2} />
                  </span>
                  <h3 className="mt-5 text-[24px] font-extrabold leading-tight md:text-[28px]">
                    {feature.label[locale]}
                  </h3>
                  <p className="mt-2.5 max-w-sm text-[15px] leading-relaxed text-white/65">
                    {feature.message[locale]}
                  </p>
                </div>

                <p className="relative mt-6 text-[13px] font-semibold text-gold-400">
                  {locale === 'ar'
                    ? 'يصلك التنبيه خلال ثوانٍ'
                    : 'The alert reaches you in seconds'}
                </p>
              </article>
            </Reveal>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:gap-4">
            {column.map((r, i) => {
              const a = ACCENTS[i % ACCENTS.length]!;
              return (
                <Reveal key={r.key} delay={60 + i * 50} className="h-full">
                  <article
                    className={cn(
                      'group relative flex h-full items-start gap-3.5 overflow-hidden rounded-[22px] bg-white/80 p-5 ring-1 backdrop-blur',
                      'transition-all duration-500 hover:-translate-y-1 hover:bg-white hover:shadow-[var(--shadow-lift)]',
                      a.ring,
                    )}
                  >
                    <span
                      aria-hidden
                      style={{ background: `radial-gradient(circle, ${a.bloom}, transparent 70%)` }}
                      className="pointer-events-none absolute -top-8 end-0 size-28 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
                    />
                    <span
                      className={cn(
                        'relative grid size-11 shrink-0 place-items-center rounded-2xl transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6',
                        a.chip,
                      )}
                    >
                      <Icon name={r.icon} className="size-5" strokeWidth={2.2} />
                    </span>
                    <span className="relative pt-1.5 text-[14px] font-bold leading-snug text-navy-900">
                      {r.label[locale]}
                    </span>
                  </article>
                </Reveal>
              );
            })}
          </div>
          </div>

          {/* Second row: three across. */}
          <RevealStagger className="grid gap-3 sm:grid-cols-3 lg:gap-4">
          {row.map((r, i) => {
            const a = ACCENTS[(i + 2) % ACCENTS.length]!;
            return (
              <Reveal key={r.key} delay={160 + i * 50} className="h-full">
                <article
                  className={cn(
                    'group relative flex h-full items-start gap-3.5 overflow-hidden rounded-[22px] bg-white/80 p-5 ring-1 backdrop-blur',
                    'transition-all duration-500 hover:-translate-y-1 hover:bg-white hover:shadow-[var(--shadow-lift)]',
                    a.ring,
                  )}
                >
                  <span
                    aria-hidden
                    style={{ background: `radial-gradient(circle, ${a.bloom}, transparent 70%)` }}
                    className="pointer-events-none absolute -top-8 end-0 size-28 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
                  />
                  <span
                    className={cn(
                      'relative grid size-11 shrink-0 place-items-center rounded-2xl transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6',
                      a.chip,
                    )}
                  >
                    <Icon name={r.icon} className="size-5" strokeWidth={2.2} />
                  </span>
                  <span className="relative pt-1.5 text-[14px] font-bold leading-snug text-navy-900">
                    {r.label[locale]}
                  </span>
                </article>
              </Reveal>
            );
          })}
          </RevealStagger>
        </div>
      </div>
    </section>
  );
}
