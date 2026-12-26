import { getTranslations } from 'next-intl/server';
import { ShieldCheck, MessageCircle, Zap, BellRing, Car } from 'lucide-react';

const ITEMS = [
  { key: 'privacy', Icon: ShieldCheck, tone: 'navy' },
  { key: 'whatsapp', Icon: MessageCircle, tone: 'green' },
  { key: 'noApp', Icon: Zap, tone: 'navy' },
  { key: 'instant', Icon: BellRing, tone: 'navy' },
  { key: 'saudi', Icon: Car, tone: 'navy' },
] as const;

/**
 * The five reassurances, in a card that overlaps the hero — the lift that
 * makes the page feel layered rather than stacked.
 */
export async function TrustBar() {
  const t = await getTranslations('trust');

  return (
    <div className="container-site relative z-10 -mt-10 md:-mt-12">
      <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] border border-line bg-line shadow-[0_18px_48px_-12px_rgb(12_27_47_/_0.18)] sm:grid-cols-3 lg:grid-cols-5">
        {ITEMS.map(({ key, Icon, tone }) => (
          <li
            key={key}
            className="flex flex-col items-center gap-2.5 bg-white px-3 py-6 text-center"
          >
            <Icon
              className={tone === 'green' ? 'size-7 text-success' : 'size-7 text-navy-700'}
              strokeWidth={2.2}
              aria-hidden
            />
            <span className="text-[13px] font-bold leading-snug text-navy-900 md:text-sm">
              {t(key)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
