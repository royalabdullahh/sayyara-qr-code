import { cn } from '@/lib/utils/cn';
import { LogoMark } from './logo';

/**
 * The physical product, drawn rather than photographed: a white tag with
 * the logo, a QR code and a "scan to contact" line.
 *
 * Drawing it keeps the hero sharp on every screen, needs no photo shoot
 * before launch, and costs nothing to load. Swap in a real photograph
 * once product shots exist — the layout does not change.
 */

/** A deterministic QR-like pattern. Decorative: it is not a real code. */
function QrPattern({ className }: { className?: string }) {
  // Fixed bit pattern so the render is identical on server and client.
  const SIZE = 21;
  const bits: boolean[] = [];
  let seed = 0x2f6a;
  for (let i = 0; i < SIZE * SIZE; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    bits.push(((seed >> 16) & 1) === 1);
  }

  const isFinder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= SIZE - 7 && y < 7) || (x < 7 && y >= SIZE - 7);

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={className} aria-hidden focusable="false">
      <rect width={SIZE} height={SIZE} fill="#fff" />
      {bits.map((on, i) => {
        const x = i % SIZE;
        const y = Math.floor(i / SIZE);
        if (!on || isFinder(x, y)) return null;
        return <rect key={i} x={x} y={y} width="1" height="1" fill="#0C1B2F" />;
      })}
      {/* three finder squares */}
      {[
        [0, 0],
        [SIZE - 7, 0],
        [0, SIZE - 7],
      ].map(([fx, fy]) => (
        <g key={`${fx}-${fy}`} fill="#0C1B2F">
          <rect x={fx} y={fy} width="7" height="7" />
          <rect x={fx + 1} y={fy + 1} width="5" height="5" fill="#fff" />
          <rect x={fx + 2} y={fy + 2} width="3" height="3" />
        </g>
      ))}
    </svg>
  );
}

export function TagSticker({
  className,
  label,
  caption,
}: {
  className?: string;
  /** Alt text: this stands in for a product photograph. */
  label?: string;
  caption?: string;
}) {
  return (
    <div className={cn('relative [container-type:inline-size]', className)} role="img" aria-label={label}>
      <div className="rounded-[14px] bg-white p-2 shadow-[0_10px_30px_-10px_rgb(0_0_0_/_0.35)] ring-1 ring-black/5">
        <div className="flex items-center justify-center gap-[0.4em] pb-[0.5em] text-[clamp(7px,9cqw,11px)]">
          <LogoMark className="size-[1.4em] shrink-0 text-navy-900" />
          <span dir="ltr" className="font-extrabold leading-none tracking-tight text-navy-900">
            SAYYARA
            <span className="decoration-gold-500 underline decoration-[0.15em] underline-offset-[0.12em]">
              QR
            </span>
          </span>
        </div>
        <QrPattern className="w-full rounded-[6px]" />
        <p className="whitespace-nowrap pt-[0.6em] text-center text-[clamp(5px,6cqw,9px)] font-semibold leading-none tracking-wide text-ink-muted">
          {caption ?? 'SCAN TO CONTACT'}
        </p>
      </div>
    </div>
  );
}
