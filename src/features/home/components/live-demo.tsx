'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { cn } from '@/lib/utils/cn';

/**
 * The live demo.
 *
 * Built from the supplied design: the scanner's phone on one side, the
 * owner's on the other, and wires that carry the chosen reason through a
 * shield hub between them.
 *
 * The wires are measured from the real layout rather than hard-coded, so
 * they follow any width and mirror correctly in Arabic — a drawn path
 * would drift the moment the type or the breakpoint changed.
 */

type Reason = {
  id: string;
  label: { ar: string; en: string };
  message: { ar: string; en: string };
  icon: string;
};

const REASONS: Reason[] = [
  {
    id: 'blocking',
    label: { ar: 'السيارة تسد الطريق', en: 'Blocking my car' },
    message: { ar: 'سيارتك تسد سيارة أخرى.', en: 'Your car is blocking another car.' },
    icon: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M5.6 5.6l12.8 12.8',
  },
  {
    id: 'lights',
    label: { ar: 'الأنوار مضاءة', en: 'Lights left on' },
    message: { ar: 'أنوار سيارتك ما زالت مضاءة.', en: 'Your car lights are still on.' },
    icon: 'M9 18h6M10 21h4M9 15c0-1.5-.8-2.3-1.5-3.2a5.7 5.7 0 1 1 9 0C15.8 12.7 15 13.5 15 15z',
  },
  {
    id: 'window',
    label: { ar: 'النافذة مفتوحة', en: 'Window open' },
    message: { ar: 'إحدى نوافذك مفتوحة.', en: 'One of your windows is open.' },
    icon: 'M3 19V12L9 5h12v14zM3 12h18',
  },
  {
    id: 'door',
    label: { ar: 'الباب أو الصندوق مفتوح', en: 'Door or boot open' },
    message: { ar: 'الباب أو الصندوق مفتوح.', en: 'A door or the boot is open.' },
    icon: 'M5 21V5l9-2v18zM14 5h5v16M3 21h18M11 12v1',
  },
  {
    id: 'tyre',
    label: { ar: 'إطار فارغ', en: 'Flat tyre' },
    message: { ar: 'يبدو أن أحد إطاراتك فارغ.', en: 'One of your tyres looks flat.' },
    icon: 'M12 4L2.5 20h19zM12 10v4M12 17v.5',
  },
  {
    id: 'leak',
    label: { ar: 'تسرب وقود أو زيت', en: 'Fuel or oil leak' },
    message: { ar: 'يوجد تسرب أسفل سيارتك.', en: 'Something is leaking under your car.' },
    icon: 'M12 3c3.5 4.2 6 7 6 10.5a6 6 0 0 1-12 0C6 10 8.5 7.2 12 3z',
  },
];

/** Shown on load, so the section never opens empty. */
const START_WITH = 'tyre';
const TRAVEL_MS = 900;

type Phase = 'idle' | 'travel' | 'done';

export function LiveDemo() {
  const t = useTranslations('demo');
  const locale = useLocale() as 'ar' | 'en';
  const ar = locale === 'ar';

  const first = REASONS.find((r) => r.id === START_WITH) ?? REASONS[0]!;
  const [current, setCurrent] = useState<Reason>(first);
  const [delivered, setDelivered] = useState<Reason | null>(first);
  const [past, setPast] = useState<Reason[]>([]);
  const [phase, setPhase] = useState<Phase>('done');

  const stageRef = useRef<HTMLDivElement>(null);
  const theirsRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const wiresRef = useRef<SVGSVGElement>(null);
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /**
   * Draws the wires from the rendered boxes.
   *
   * Everything is measured: the hub's position, where each button's wire
   * leaves the phone, and where the delivery slot begins. That is what
   * lets the same code serve the side-by-side layout, the stacked one,
   * and Arabic's mirrored direction.
   */
  const drawWires = useCallback(() => {
    const stage = stageRef.current;
    const theirs = theirsRef.current;
    const slot = slotRef.current;
    const hub = hubRef.current;
    const wires = wiresRef.current;
    if (!stage || !theirs || !slot || !hub || !wires) return;

    const s = stage.getBoundingClientRect();
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return {
        l: r.left - s.left,
        r: r.right - s.left,
        t: r.top - s.top,
        b: r.bottom - s.top,
        x: (r.left + r.right) / 2 - s.left,
        y: (r.top + r.bottom) / 2 - s.top,
      };
    };

    const phone = box(theirs);
    const target = box(slot);
    const btn = buttonsRef.current.filter(Boolean).map((b) => box(b!));
    if (btn.length === 0) return;

    const stacked = window.matchMedia('(max-width: 859px)').matches;
    const rtl = getComputedStyle(stage).direction === 'rtl';

    let hx: number;
    let hy: number;
    let starts: string[];
    let out: string;

    if (stacked) {
      hx = phone.x;
      hy = phone.b + 40;
      starts = btn.map((b) => {
        const y = phone.b;
        const m = (hy - y) * 0.9;
        return `M${b.x} ${y}C${b.x} ${y + m} ${hx} ${y} ${hx} ${hy}`;
      });
      out = `M${hx} ${hy}V${target.t - 28}`;
    } else {
      hx = s.width / 2;
      hy = (btn[0]!.t + btn[btn.length - 1]!.b) / 2;
      starts = btn.map((b) => {
        const x = rtl ? b.l : b.r;
        const m = (hx - x) * 0.55;
        return `M${x} ${b.y}C${x + m} ${b.y} ${hx - m} ${hy} ${hx} ${hy}`;
      });
      out = `M${hx} ${hy}H${rtl ? target.r : target.l}`;
    }

    hub.style.left = `${hx}px`;
    hub.style.top = `${hy}px`;

    const i = REASONS.findIndex((r) => r.id === current.id);
    wires.innerHTML =
      [...starts, out].map((d) => `<path class="ld-base" d="${d}"/>`).join('') +
      (i < 0
        ? ''
        : `<path class="ld-live ld-in" pathLength="1" d="${starts[i]}"/>` +
          `<path class="ld-live ld-out" pathLength="1" d="${out}"/>`);
  }, [current]);

  useLayoutEffect(() => {
    drawWires();
    const stage = stageRef.current;
    if (!stage) return;
    const ro = new ResizeObserver(drawWires);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [drawWires]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function send(r: Reason) {
    if (timer.current) clearTimeout(timer.current);

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setCurrent(r);
    setPast((p) =>
      delivered && delivered.id !== r.id
        ? [delivered, ...p.filter((x) => x.id !== delivered.id && x.id !== r.id)]
        : p,
    );

    if (calm) {
      setDelivered(r);
      setPhase('done');
      return;
    }

    setDelivered(null);
    setPhase('travel');
    timer.current = setTimeout(() => {
      setDelivered(r);
      setPhase('done');
    }, TRAVEL_MS);
  }

  return (
    <section
      id="demo"
      aria-labelledby="ld-title"
      className="ld relative overflow-hidden px-5 pb-[4.5rem] pt-[4.5rem] text-white md:px-8 md:pb-28 md:pt-28"
      style={{
        background:
          'radial-gradient(90% 60% at 50% 0%, #21324d 0%, #131a26 70%, #101621 100%)',
      }}
    >
      <div className="mb-10 flex flex-col items-center gap-3 text-center md:mb-14 md:gap-4">
        <span className="rounded-full bg-[#2e3e58] px-4 py-2 text-[12px] font-bold tracking-[0.12em] text-[#f5e094] md:text-[13px]">
          {ar ? 'عرض مباشر' : 'LIVE DEMO'}
        </span>
        <h2
          id="ld-title"
          className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.035em] text-balance md:text-[52px] lg:text-[60px]"
        >
          {t('title')}
        </h2>
        <p className="text-[16px] leading-relaxed text-[#c3cad8] md:text-[19px]">
          {t('subtitle')}
        </p>
      </div>

      <div
        ref={stageRef}
        data-phase={phase}
        className="ld-stage relative mx-auto flex max-w-[1240px] flex-col items-center gap-[5.75rem] min-[860px]:flex-row min-[860px]:justify-between min-[860px]:gap-0"
      >
        {/* Their phone */}
        <div className="flex w-full max-w-[26rem] flex-col items-center gap-2.5 min-[860px]:w-[clamp(300px,31vw,380px)] min-[860px]:gap-4">
          <span className="text-[13px] font-bold tracking-[0.06em] text-[#c3cad8] md:text-[14px]">
            {t('scannerLabel')}
          </span>

          <div
            ref={theirsRef}
            className="flex w-full flex-col gap-3 rounded-[36px] border-[9px] border-[#162030] bg-white px-3.5 pb-3.5 pt-4 text-[#162030] shadow-[0_0_0_1px_#2e3e58] min-[860px]:h-[41.25rem] min-[860px]:gap-0 min-[860px]:rounded-[52px] min-[860px]:border-[12px] min-[860px]:px-0 min-[860px]:pb-0 min-[860px]:pt-7"
          >
            <div className="grid grid-cols-[1fr_auto] items-center gap-x-2.5 gap-y-1.5 px-1 min-[860px]:flex min-[860px]:h-[9.5rem] min-[860px]:flex-col min-[860px]:items-start min-[860px]:gap-3 min-[860px]:px-6">
              <h3 className="text-[16px] font-bold leading-tight tracking-[-0.02em] text-balance min-[860px]:text-[22px]">
                {t('scanTitle')}
              </h3>
              <Plate compact />
              <p className="col-span-2 row-start-2 text-[14px] font-medium text-[#525c7a] min-[860px]:col-auto min-[860px]:row-auto min-[860px]:mt-1 min-[860px]:text-[16px]">
                {ar ? 'ما سبب تواصلك؟' : 'Why are you getting in touch?'}
              </p>
            </div>

            <div
              role="group"
              aria-label={ar ? 'ما سبب تواصلك؟' : 'Why are you getting in touch?'}
              className="grid grid-cols-2 gap-2 min-[860px]:flex min-[860px]:flex-col min-[860px]:gap-2 min-[860px]:ps-[18px]"
            >
              {REASONS.map((r, i) => {
                const on = current.id === r.id;
                return (
                  <button
                    key={r.id}
                    ref={(el) => {
                      buttonsRef.current[i] = el;
                    }}
                    type="button"
                    aria-pressed={on}
                    onClick={() => send(r)}
                    className={cn(
                      'ld-reason flex min-h-[52px] items-center gap-2.5 rounded-[16px] border-2 px-3 py-1.5',
                      'text-start text-[14px] font-bold leading-tight',
                      'min-[860px]:h-14 min-[860px]:min-h-0 min-[860px]:gap-3.5 min-[860px]:rounded-e-none',
                      'min-[860px]:rounded-s-[28px] min-[860px]:border-e-0 min-[860px]:px-4 min-[860px]:text-[17px]',
                      on
                        ? 'border-[#efd46c] bg-[#efd46c]'
                        : 'border-[#d9e2f0] bg-white hover:bg-[#e8f1fd]',
                    )}
                  >
                    <Glyph d={r.icon} className="size-[22px] shrink-0 min-[860px]:size-6" />
                    <span>{ar ? r.label.ar : r.label.en}</span>
                  </button>
                );
              })}
            </div>

            <p className="flex items-center justify-center gap-2 text-[13px] text-[#525c7a] min-[860px]:mt-5 min-[860px]:text-[15px]">
              <Glyph
                d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"
                className="size-4 shrink-0"
              />
              {t('noNumber')}
            </p>
          </div>
        </div>

        {/* The wires and the hub between the two phones. */}
        <svg
          ref={wiresRef}
          aria-hidden
          className="ld-wires pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-visible fill-none"
        />
        <div
          ref={hubRef}
          aria-hidden
          className="ld-hub absolute z-[2] flex size-[3.875rem] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-[#3f506e] bg-[#162030] text-[#c3cad8] transition-colors duration-200 min-[860px]:size-[7.25rem] min-[860px]:border-4"
        >
          <Glyph
            d="M12 3l7 3v5c0 5-3 8-7 10c-4-2-7-5-7-10V6zM9 12l2 2l4-4"
            className="size-[30px] min-[860px]:size-14"
            strokeWidth={1.7}
          />
        </div>

        {/* Your phone */}
        <div className="flex w-full max-w-[26rem] flex-col items-center gap-2.5 min-[860px]:w-[clamp(300px,31vw,380px)] min-[860px]:gap-4">
          <span className="text-[13px] font-bold tracking-[0.06em] text-[#c3cad8] md:text-[14px]">
            {t('ownerLabel')}
          </span>

          <div className="flex w-full flex-col overflow-hidden rounded-[36px] border-[9px] border-[#101621] bg-[#162030] p-3 shadow-[0_0_0_1px_#2e3e58] min-[860px]:h-[41.25rem] min-[860px]:gap-3.5 min-[860px]:rounded-[52px] min-[860px]:border-[12px] min-[860px]:px-5 min-[860px]:pb-6 min-[860px]:pt-11">
            <span className="ld-bell mb-3.5 hidden size-[7.25rem] shrink-0 items-center justify-center self-center rounded-full border border-[#2e3e58] text-[#efd46c] min-[860px]:flex">
              <span className="flex size-[4.875rem] items-center justify-center rounded-full bg-[#2d3645]">
                <Glyph
                  d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4M2.5 9c.2-2 1-3.6 2.2-5M21.5 9c-.2-2-1-3.6-2.2-5"
                  className="size-[38px]"
                  strokeWidth={1.8}
                />
              </span>
            </span>

            <div
              ref={slotRef}
              aria-live="polite"
              className="flex h-[9.5rem] shrink-0 flex-col justify-center min-[860px]:h-[13.5rem]"
            >
              {delivered ? (
                <div className="ld-card flex h-full flex-col items-start justify-between gap-1.5 rounded-[22px] bg-[#efd46c] p-4 text-[#162030] min-[860px]:gap-2.5 min-[860px]:rounded-3xl min-[860px]:px-[22px] min-[860px]:py-5">
                  <div className="flex items-center gap-3.5">
                    <span className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-[#162030] text-[#efd46c] min-[860px]:size-12">
                      <Glyph
                        d={delivered.icon}
                        className="size-[21px] min-[860px]:size-[26px]"
                      />
                    </span>
                    <strong className="text-[20px] font-extrabold leading-[1.12] tracking-[-0.025em] min-[860px]:text-[23px]">
                      {ar ? delivered.label.ar : delivered.label.en}
                    </strong>
                  </div>
                  <p className="text-[15px] font-medium leading-snug min-[860px]:text-[17px]">
                    {ar ? delivered.message.ar : delivered.message.en}
                  </p>
                  <Plate small />
                </div>
              ) : (
                <p className="px-6 text-center text-[16px] leading-relaxed text-[#c3cad8] min-[860px]:text-[19px]">
                  {t('subtitle')}
                </p>
              )}
            </div>

            {/* Earlier messages, then empty rows. Desktop only: on a phone
                the card is the whole story and rows only add height. */}
            <div className="hidden gap-3 min-[860px]:grid">
              {[0, 1].map((i) => {
                const r = past[i];
                return (
                  <div
                    key={i}
                    aria-hidden={!r}
                    className="flex h-[4.5rem] shrink-0 items-center gap-3.5 rounded-[20px] bg-[#1d2736] px-4 text-[16px] font-semibold text-[#c3cad8]"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#343d4a]">
                      {r ? <Glyph d={r.icon} className="size-[21px]" /> : null}
                    </span>
                    {r ? (
                      <span>{ar ? r.label.ar : r.label.en}</span>
                    ) : (
                      <span className="grid flex-1 gap-2.5">
                        <i className="block h-[11px] w-4/5 rounded-[9px] bg-[#343d4a]" />
                        <i className="block h-[11px] w-2/5 rounded-[9px] bg-[#343d4a]" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A Saudi plate, as it appears on the scanner's screen. */
function Plate({ compact, small }: { compact?: boolean; small?: boolean }) {
  return (
    <span
      dir="ltr"
      className={cn(
        'inline-flex shrink-0 items-stretch overflow-hidden whitespace-nowrap border-2 border-current font-bold',
        small ? 'rounded-[7px] text-[13px] leading-[18px]' : 'rounded-[9px]',
        compact && 'text-[12px] leading-4 min-[860px]:text-[17px] min-[860px]:leading-[22px]',
      )}
    >
      {!small ? (
        <span className="flex items-center bg-[#162030] px-1.5 text-[9px] text-white min-[860px]:px-[9px] min-[860px]:text-[10px]">
          KSA
        </span>
      ) : null}
      <span
        lang="ar"
        className={cn(
          small ? 'py-1 pe-0 ps-2.5' : 'py-[5px] pe-0 ps-2 min-[860px]:py-[7px] min-[860px]:ps-3.5',
        )}
      >
        رسك
      </span>
      <span
        className={cn(
          'tracking-[0.02em]',
          small ? 'px-2.5 py-1' : 'px-[7px] py-[5px] min-[860px]:px-3.5 min-[860px]:py-[7px] min-[860px]:tracking-[0.08em]',
        )}
      >
        RSK ••47
      </span>
    </span>
  );
}

function Glyph({
  d,
  className,
  strokeWidth = 2,
}: {
  d: string;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}
