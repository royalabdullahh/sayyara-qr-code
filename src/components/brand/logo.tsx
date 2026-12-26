import { cn } from '@/lib/utils/cn';

/**
 * The SAYYARAQR mark: a car with a scan wave, echoing the reference art.
 * Drawn inline so it is crisp at any size, needs no request, and can take
 * its colour from the surface it sits on.
 *
 * The mark is never mirrored in Arabic: a logo is an image, not text.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 32"
      fill="none"
      className={cn('size-8', className)}
      aria-hidden
      focusable="false"
    >
      {/* car body */}
      <path
        d="M4 23.5v2.2A1.3 1.3 0 0 0 5.3 27h2.4A1.3 1.3 0 0 0 9 25.7v-1.2h14v1.2A1.3 1.3 0 0 0 24.3 27h2.4A1.3 1.3 0 0 0 28 25.7v-2.4a4 4 0 0 0 1-2.6v-4a2.6 2.6 0 0 0-1.9-2.5l-1.5-4.1A4 4 0 0 0 21.8 7.5h-9.6a4 4 0 0 0-3.8 2.6L6.9 14.2A2.6 2.6 0 0 0 5 16.7v4a4 4 0 0 0 1 2.6Z"
        fill="currentColor"
      />
      {/* windscreen cut-out */}
      <path
        d="M10.1 11.2a1.6 1.6 0 0 1 1.5-1h10.8a1.6 1.6 0 0 1 1.5 1l1.2 3.3H8.9Z"
        className="fill-white"
      />
      <circle cx="9.5" cy="19" r="1.6" className="fill-white" />
      <circle cx="24.5" cy="19" r="1.6" className="fill-white" />
      {/* scan waves */}
      <path
        d="M29.5 9.5a6 6 0 0 1 0 7"
        stroke="var(--color-gold-500)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M33.5 6.5a10.5 10.5 0 0 1 0 13"
        stroke="var(--color-gold-500)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({
  className,
  tone = 'navy',
  showText = true,
}: {
  className?: string;
  tone?: 'navy' | 'white';
  showText?: boolean;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark className={cn('size-8 shrink-0', tone === 'white' ? 'text-white' : 'text-navy-900')} />
      {showText ? (
        <span
          dir="ltr"
          className={cn(
            'text-[19px] font-extrabold tracking-tight',
            tone === 'white' ? 'text-white' : 'text-navy-900',
          )}
        >
          SAYYARA
          <span
            className={
              tone === 'white'
                ? 'text-gold-500'
                : // On white, gold fails contrast, so the QR is navy with
                  // a gold underline carrying the accent instead.
                  'decoration-gold-500 underline decoration-[3px] underline-offset-[3px]'
            }
          >
            QR
          </span>
        </span>
      ) : null}
    </span>
  );
}
