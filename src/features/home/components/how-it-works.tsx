'use client';
import { useTranslations, useLocale } from 'next-intl';
import { QrCode, MessageCircle, BellRing, CheckCircle2, type LucideIcon } from 'lucide-react';
import { useScrollProgress, useReveal } from '@/hooks/use-reveal';
import { cn } from '@/lib/utils/cn';

/*
 * Each step has its own tint, strong enough to tell the cards apart.
 *
 * They used to end in `to-white/80`, which washed the colour straight out
 * and left four near-identical pale cards.
 */
const STEPS: { n: 1 | 2 | 3 | 4; Icon: LucideIcon; tint: string }[] = [
  { n: 1, Icon: QrCode, tint: 'from-[#c9dcfb]/90 via-[#e4ecfb]/70 to-white/55' },
  { n: 2, Icon: MessageCircle, tint: 'from-[#fbe6b4]/90 via-[#fdf3dc]/70 to-white/55' },
  { n: 3, Icon: BellRing, tint: 'from-[#bfe6e1]/90 via-[#ddf0ee]/70 to-white/55' },
  { n: 4, Icon: CheckCircle2, tint: 'from-[#d2cdf7]/90 via-[#e8eaf9]/70 to-white/55' },
];

/**
 * The car that travels along the flow line as the section scrolls.
 *
 * Positioned with CSS `offset-path`, not inside the SVG: the spine's SVG
 * is stretched with preserveAspectRatio="none" to fill the column, which
 * would squash any shape drawn in it.
 *
 * The two paths differ because the spine does: a curve on desktop, a
 * straight line on a phone where there is no room to bend.
 */
function FlowRider({ progress }: { progress: number }) {
  // The same 1.25 the stroke uses, so car and line end together.
  const travelled = Math.min(progress * 1.25, 1);

  return (
    <>
      <span
        aria-hidden
        className="flow-rider flow-rider--desktop hidden md:block"
        style={{ offsetDistance: `${travelled * 100}%` }}
      >
        <CarGlyph />
      </span>
      <span
        aria-hidden
        className="flow-rider flow-rider--mobile md:hidden"
        style={{ offsetDistance: `${travelled * 100}%` }}
      >
        <CarGlyph />
      </span>
    </>
  );
}

/** A small car, drawn to point along its path of travel. */
function CarGlyph() {
  return (
    <svg viewBox="0 0 40 22" className="size-9 drop-shadow-[0_6px_14px_rgb(11_26_46_/_0.35)]">
      <rect x="1" y="8" width="38" height="11" rx="4.5" fill="var(--color-navy-900)" />
      <path d="M9 8 L13 2 H27 L31 8 Z" fill="var(--color-navy-700)" />
      <rect x="13.5" y="3" width="13" height="4.5" rx="1.5" fill="var(--color-gold-400)" opacity=".9" />
      <circle cx="11" cy="19" r="3" fill="var(--color-navy-950)" />
      <circle cx="29" cy="19" r="3" fill="var(--color-navy-950)" />
      <circle cx="38" cy="13" r="2" fill="var(--color-gold-500)" />
    </svg>
  );
}

/** One step: a card on one side, a node on the spine. */
function Step({
  n,
  Icon,
  tint,
  title,
  body,
  side,
  reached,
}: {
  n: number;
  Icon: LucideIcon;
  tint: string;
  title: string;
  body: string;
  side: 'start' | 'end';
  reached: boolean;
}) {
  const { ref, state } = useReveal<HTMLLIElement>();

  return (
    <li
      ref={ref}
      data-reveal={state === 'idle' ? undefined : state}
      className={cn(
        'reveal relative grid items-center gap-6 md:grid-cols-[1fr_auto_1fr] md:gap-0',
      )}
    >
      {/* Card. On desktop it takes one side; on mobile everything stacks
          to the right of the spine. */}
      <div
        className={cn(
          'ps-16 md:ps-0',
          side === 'start' ? 'md:col-start-1 md:pe-10 md:text-end' : 'md:col-start-3 md:ps-10',
        )}
      >
        <div
          className={cn(
            'ring-gradient group relative overflow-hidden rounded-[26px] bg-gradient-to-br p-6 md:p-7',
            // Real glass: the blur has to be strong enough to see.
            'backdrop-blur-xl',
            'shadow-[var(--shadow-lift)] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[var(--shadow-float)]',
            tint,
          )}
        >
          <span className="numeric text-[12px] font-bold tracking-[0.18em] text-ink-muted/70">
            {String(n).padStart(2, '0')}
          </span>
          <h3 className="mt-2 text-[20px] font-extrabold leading-tight text-navy-900 md:text-[22px]">
            {title}
          </h3>
          <p className="mt-2.5 text-[15px] leading-relaxed text-ink-muted">{body}</p>

          {/* A faint oversized glyph, so each card differs at a glance */}
          <Icon
            aria-hidden
            className={cn(
              'pointer-events-none absolute -bottom-5 size-28 text-navy-900/[0.045] transition-transform duration-700 group-hover:scale-110',
              side === 'start' ? 'md:-start-4 -end-4 md:end-auto' : '-end-4',
            )}
            strokeWidth={1}
          />
        </div>
      </div>

      {/* The node that sits on the spine */}
      <div className="absolute start-0 top-6 md:static md:col-start-2 md:self-center">
        <span
          className={cn(
            'relative grid size-12 place-items-center rounded-full transition-all duration-500 md:size-16',
            reached
              ? 'bg-navy-900 text-gold-400 shadow-[0_0_0_6px_var(--color-page),0_10px_30px_-8px_rgb(11_26_46_/_0.5)]'
              : 'bg-white text-ink-muted/50 shadow-[0_0_0_6px_var(--color-page),var(--shadow-soft)]',
          )}
        >
          {reached ? (
            <span
              aria-hidden
              className="absolute inset-0 animate-[pulse-ring_2.6s_ease-out_infinite] rounded-full bg-gold-400/35"
            />
          ) : null}
          <Icon className="size-5 md:size-6" strokeWidth={2} aria-hidden />
        </span>
      </div>
    </li>
  );
}

export function HowItWorks() {
  const t = useTranslations('how');
  const locale = useLocale();
  const { ref, progress } = useScrollProgress<HTMLDivElement>();

  // The curve is drawn once, then revealed by shortening the dash offset
  // as the section scrolls past, so the line appears to grow downward.
  const LEN = 1200;
  const offset = LEN * (1 - Math.min(progress * 1.25, 1));

  return (
    <section id="how" className="section bg-dots rule-soft relative overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(48rem_32rem_at_50%_0%,rgb(47_93_150_/_0.13),transparent_65%)]"
      />

      <div className="container-site relative">
        <header className="mx-auto mb-14 max-w-2xl text-center md:mb-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-navy-600 backdrop-blur">
            {locale === 'ar' ? 'الطريقة' : 'The flow'}
          </span>
          <h2 className="mt-4 text-[30px] leading-tight text-navy-900 md:text-[42px]">
            {t('title')}
          </h2>
          <p className="mt-3 text-[16px] text-ink-muted md:text-[17px]">{t('subtitle')}</p>
        </header>

        <div ref={ref} className="relative">
          {/* The spine. It curves between the nodes, and is mirrored in
              Arabic so it always flows with the reading direction. */}
          <svg
            aria-hidden
            viewBox="0 0 200 1000"
            preserveAspectRatio="none"
            className="pointer-events-none absolute start-6 top-0 h-full w-[3rem] -translate-x-1/2 md:start-1/2 md:w-[13rem] rtl:translate-x-1/2"
          >
            <path
              d="M100 0 C100 70, 55 95, 55 165 C55 250, 145 270, 145 375 C145 470, 55 490, 55 585 C55 680, 100 720, 100 1000"
              fill="none"
              stroke="var(--color-line)"
              strokeWidth="2"
              strokeDasharray="6 8"
              className="hidden md:block"
            />
            <path
              d="M100 0 C100 70, 55 95, 55 165 C55 250, 145 270, 145 375 C145 470, 55 490, 55 585 C55 680, 100 720, 100 1000"
              fill="none"
              stroke="url(#flow-gradient)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={LEN}
              strokeDashoffset={offset}
              className="hidden transition-[stroke-dashoffset] duration-300 ease-out md:block"
            />
            {/* Mobile: a straight spine, because a curve has no room */}
            <path
              d="M100 0 L100 1000"
              fill="none"
              stroke="var(--color-line)"
              strokeWidth="2"
              strokeDasharray="6 8"
              className="md:hidden"
            />
            <path
              d="M100 0 L100 1000"
              fill="none"
              stroke="url(#flow-gradient)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={LEN}
              strokeDashoffset={offset}
              className="transition-[stroke-dashoffset] duration-300 ease-out md:hidden"
            />
            {/*
             * A car riding the drawn tip of the line.
             *
             * offsetPath follows the same curve the stroke draws, and
             * offsetDistance is tied to the same progress, so the car sits
             * exactly where the line currently ends.
             *
             * It lives outside the stretched SVG: that one uses
             * preserveAspectRatio="none", which would squash the car along
             * with it.
             */}
            <defs>
              <linearGradient id="flow-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-gold-500)" />
                <stop offset="50%" stopColor="var(--color-navy-500)" />
                <stop offset="100%" stopColor="var(--color-teal)" />
              </linearGradient>
            </defs>
          </svg>

          <FlowRider progress={progress} />

          <ol className="relative space-y-12 md:space-y-16">
            {STEPS.map(({ n, Icon, tint }, i) => (
              <Step
                key={n}
                n={n}
                Icon={Icon}
                tint={tint}
                title={t(`step${n}Title` as 'step1Title')}
                body={t(`step${n}Body` as 'step1Body')}
                side={i % 2 === 0 ? 'start' : 'end'}
                // A node lights up once the drawn line has passed it.
                reached={progress * 1.25 > (i + 0.35) / STEPS.length}
              />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
