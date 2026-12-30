'use client';
import { useLayoutEffect, useRef } from 'react';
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
  const ref = useRef<HTMLSpanElement | null>(null);

  /*
   * The car is positioned by measuring the drawn road, not by following a
   * hand-copied duplicate of its curve: the SVG is stretched to fill its
   * column, so a second copy of the path drifts off the asphalt.
   *
   * It writes straight to the element's style rather than to React state.
   * The position is a function of the scroll, which React does not own,
   * and setting state here on every scroll frame would be a cascade of
   * renders for something the browser can do in one write.
   */
  useLayoutEffect(() => {
    const el = ref.current;
    const wrap = el?.parentElement;
    if (!el || !wrap) return;

    const svg = wrap.querySelector<SVGSVGElement>('svg[data-flow-spine]');
    if (!svg) return;

    const roads = [...svg.querySelectorAll<SVGPathElement>('path[data-road]')];
    // Only one of the two roads (desktop curve, phone line) is displayed.
    const road = roads.find((r) => r.getBoundingClientRect().width > 0) ?? roads[0];
    if (!road) return;

    const sb = svg.getBoundingClientRect();
    const wb = wrap.getBoundingClientRect();
    const len = road.getTotalLength();

    const at = len * travelled;
    const here = road.getPointAtLength(at);

    /*
     * Heading is measured over a long step, and between two points that
     * straddle the car rather than only ahead of it.
     *
     * The SVG is stretched unevenly (preserveAspectRatio="none"), so a
     * short step converts to a direction that is mostly sideways. And at
     * the very end of the path a forward-only step returns the same
     * point twice, which collapses atan2 to a meaningless angle — the
     * car snapped 90 degrees as it arrived.
     */
    const step = len * 0.03;
    const back = road.getPointAtLength(Math.max(at - step, 0));
    const next = road.getPointAtLength(Math.min(at + step, len));

    const toX = (vx: number) => sb.x - wb.x + (vx / 200) * sb.width;
    const toY = (vy: number) => sb.y - wb.y + (vy / 1000) * sb.height;

    /*
     * The glyph is drawn already pointing down the page, so a car
     * travelling straight down needs no rotation. atan2 returns +90deg
     * for that direction, so it is subtracted.
     */
    const angle =
      (Math.atan2(toY(next.y) - toY(back.y), toX(next.x) - toX(back.x)) * 180) /
        Math.PI -
      90;

    el.style.left = `${toX(here.x)}px`;
    el.style.top = `${toY(here.y)}px`;
    el.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;
    el.style.opacity = '1';
  }, [travelled]);

  return (
    <span
      ref={ref}
      aria-hidden
      // Hidden until measured, so it never flashes at the top left.
      className="pointer-events-none absolute left-0 top-0 z-10 opacity-0"
      style={{ transition: 'left .3s ease-out, top .3s ease-out, transform .3s ease-out' }}
    >
      <CarGlyph />
    </span>
  );
}

/**
 * The car on the road, seen from above.
 *
 * A top-down view, because the road is drawn from above too — a side
 * elevation on an overhead road reads as a car lying on its side. Drawn
 * nose-up so 0deg means "driving down the page".
 */
function CarGlyph() {
  return (
    <svg
      viewBox="0 0 26 46"
      className="h-11 w-[1.55rem] drop-shadow-[0_5px_12px_rgb(11_26_46_/_0.4)]"
    >
      {/* Body */}
      <rect x="2" y="1" width="22" height="44" rx="8" fill="var(--color-navy-900)" />
      {/* Roof, inset so the body shows as a sill all round */}
      <rect x="5" y="11" width="16" height="20" rx="5" fill="var(--color-navy-700)" />
      {/* Windscreen at the nose, rear window at the tail */}
      <path d="M6.5 11 L8.5 6.5 H17.5 L19.5 11 Z" fill="var(--color-sky, #cfe0f5)" opacity=".92" />
      <path d="M6.5 31 L8.5 35.5 H17.5 L19.5 31 Z" fill="var(--color-sky, #cfe0f5)" opacity=".7" />
      {/* Mirrors */}
      <rect x="0.5" y="13" width="2.5" height="4" rx="1.2" fill="var(--color-navy-800)" />
      <rect x="23" y="13" width="2.5" height="4" rx="1.2" fill="var(--color-navy-800)" />
      {/* Headlights at the nose, tail lights behind */}
      <rect x="5" y="2" width="5" height="2.6" rx="1.3" fill="var(--color-gold-300)" />
      <rect x="16" y="2" width="5" height="2.6" rx="1.3" fill="var(--color-gold-300)" />
      <rect x="5.5" y="41.5" width="4" height="2.2" rx="1.1" fill="#e8705f" />
      <rect x="16.5" y="41.5" width="4" height="2.2" rx="1.1" fill="#e8705f" />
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
}: {
  n: number;
  Icon: LucideIcon;
  tint: string;
  title: string;
  body: string;
  side: 'start' | 'end';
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
            // Not overflow-hidden: the corner badge sits half outside.
            'ring-gradient group relative rounded-[26px] bg-gradient-to-br p-6 md:p-7',
            // Real glass: the blur has to be strong enough to see.
            'backdrop-blur-xl',
            'shadow-[var(--shadow-lift)] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[var(--shadow-float)]',
            tint,
          )}
        >
          {/*
           * The step's icon as a circular badge on the card's corner,
           * as in the reference. It sits half outside the card, which is
           * what stops a row of cards reading as four plain boxes.
           */}
          <span
            aria-hidden
            className={cn(
              'absolute -top-4 grid size-12 place-items-center rounded-full',
              'bg-navy-900 text-gold-400',
              'shadow-[0_0_0_5px_var(--color-page),0_10px_24px_-8px_rgb(11_26_46_/_0.45)]',
              side === 'start' ? '-end-4' : '-start-4',
            )}
          >
            <Icon className="size-[22px]" strokeWidth={1.9} />
          </span>

          <span className="numeric text-[12px] font-bold tracking-[0.18em] text-ink-muted/70">
            {String(n).padStart(2, '0')}
          </span>
          <h3 className="mt-2 text-[20px] font-extrabold leading-tight text-navy-900 md:text-[22px]">
            {title}
          </h3>
          <p className="mt-2.5 text-[15px] leading-relaxed text-ink-muted">{body}</p>

          {/* A faint oversized glyph, so each card differs at a glance.
              Clipped by its own wrapper, since the card no longer clips. */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[26px]"
          >
            <Icon
              className={cn(
                'absolute -bottom-5 size-28 text-navy-900/[0.05] transition-transform duration-700 group-hover:scale-110',
                side === 'start' ? 'md:-start-4 -end-4 md:end-auto' : '-end-4',
              )}
              strokeWidth={1}
            />
          </span>
        </div>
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
    <section id="how" className="section rule-soft relative overflow-hidden bg-page">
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
            data-flow-spine
            viewBox="0 0 200 1000"
            preserveAspectRatio="none"
            className="pointer-events-none absolute start-6 top-0 h-full w-[3rem] -translate-x-1/2 md:start-1/2 md:w-[13rem] rtl:translate-x-1/2"
          >
            {/*
              * The spine is drawn as a road, not a line: a wide pale
              * stroke for the asphalt and a dashed white centre line, as
              * in the reference. The road is laid first and the progress
              * stroke rides on top of it.
              */}
            {/* Desktop: the curve */}
            <path
              d="M100 0 C100 70, 55 95, 55 165 C55 250, 145 270, 145 375 C145 470, 55 490, 55 585 C55 680, 100 720, 100 1000"
              fill="none"
              data-road
              stroke="#c7d9ef"
              strokeWidth="26"
              strokeLinecap="round"
              className="hidden md:block"
            />
            <path
              d="M100 0 C100 70, 55 95, 55 165 C55 250, 145 270, 145 375 C145 470, 55 490, 55 585 C55 680, 100 720, 100 1000"
              fill="none"
              stroke="url(#flow-gradient)"
              strokeWidth="26"
              opacity="0.30"
              strokeLinecap="round"
              strokeDasharray={LEN}
              strokeDashoffset={offset}
              className="hidden transition-[stroke-dashoffset] duration-300 ease-out md:block"
            />
            <path
              d="M100 0 C100 70, 55 95, 55 165 C55 250, 145 270, 145 375 C145 470, 55 490, 55 585 C55 680, 100 720, 100 1000"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeDasharray="14 18"
              strokeLinecap="round"
              className="hidden md:block"
            />

            {/* Phone: a straight road, because a curve has no room */}
            <path
              d="M100 0 L100 1000"
              fill="none"
              data-road
              stroke="#c7d9ef"
              strokeWidth="26"
              strokeLinecap="round"
              className="md:hidden"
            />
            <path
              d="M100 0 L100 1000"
              fill="none"
              stroke="url(#flow-gradient)"
              strokeWidth="26"
              opacity="0.30"
              strokeLinecap="round"
              strokeDasharray={LEN}
              strokeDashoffset={offset}
              className="transition-[stroke-dashoffset] duration-300 ease-out md:hidden"
            />
            <path
              d="M100 0 L100 1000"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeDasharray="14 18"
              strokeLinecap="round"
              className="md:hidden"
            />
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
              />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
