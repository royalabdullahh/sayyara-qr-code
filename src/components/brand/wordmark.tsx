import { cn } from '@/lib/utils/cn';

/**
 * The SAYYARAQR wordmark as text.
 *
 * dir="ltr" is the whole point: Latin letters inside an Arabic (RTL) page
 * are reordered by the bidi algorithm, and "SAYYARA" + "QR" in two spans
 * renders as "QRSAYYARA". Isolating it keeps the name the right way round
 * in both languages.
 *
 * Text rather than the drawn Logo component wherever the mark sits in a
 * dense bar and must line up with other text.
 */
export function Wordmark({
  className,
  accent = 'gold',
}: {
  className?: string;
  /** Colour of the "QR", against the surface it sits on. */
  accent?: 'gold' | 'navy';
}) {
  return (
    <span
      dir="ltr"
      className={cn('font-extrabold tracking-tight', className)}
    >
      SAYYARA
      <span className={accent === 'gold' ? 'text-gold-500' : 'text-navy-500'}>QR</span>
    </span>
  );
}
