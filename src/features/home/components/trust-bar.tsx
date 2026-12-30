import { getTranslations } from 'next-intl/server';
import { ShieldCheck, MessageCircle, Zap, BellRing, Car } from 'lucide-react';

const ITEMS = [
  { key: 'privacy', Icon: ShieldCheck, tone: 'navy' },
  { key: 'whatsapp', Icon: MessageCircle, tone: 'green' },
  { key: 'noApp', Icon: Zap, tone: 'gold' },
  { key: 'instant', Icon: BellRing, tone: 'navy' },
  { key: 'saudi', Icon: Car, tone: 'teal' },
] as const;

const TONE = {
  navy: 'bg-navy-900/[0.06] text-navy-700',
  green: 'bg-success/10 text-success',
  gold: 'bg-gold-500/20 text-gold-700',
  teal: 'bg-teal/10 text-teal',
} as const;

/**
 * The five reassurances, in a frosted card that overlaps the hero — the
 * lift that makes the page feel layered rather than stacked.
 */
export async function TrustBar() {
  const t = await getTranslations('trust');

  /*
   * Its own band, with equal space above and below.
   *
   * It used to be pulled up with a negative margin, which left it
   * straddling the line between the hero and the next section — half on
   * each ground and centred on neither.
   */
  return (
    <div className="container-site relative z-20 py-14 md:py-20">
      <ul className="glass ring-gradient grid grid-cols-2 gap-1 rounded-[26px] p-2 shadow-[var(--shadow-float)] sm:grid-cols-3 lg:grid-cols-5">
        {ITEMS.map(({ key, Icon, tone }) => (
          <li
            key={key}
            className="group flex flex-col items-center gap-2.5 rounded-[20px] px-3 py-5 text-center transition-colors duration-300 hover:bg-white/70"
          >
            <span
              className={`grid size-11 place-items-center rounded-2xl transition-transform duration-300 group-hover:scale-110 ${TONE[tone]}`}
            >
              <Icon className="size-5" strokeWidth={2.2} aria-hidden />
            </span>
            <span className="text-[13px] font-bold leading-snug text-navy-900 md:text-sm">
              {t(key)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
