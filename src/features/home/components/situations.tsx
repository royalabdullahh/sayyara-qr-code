import { getTranslations, getLocale } from 'next-intl/server';
import { Section, SectionHeader } from '@/components/ui/section';
import { Icon } from '@/components/ui/icon';
import { getContactReasons } from '@/lib/data/catalogue';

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
    <Section id="situations" tone="surface">
      <SectionHeader title={t('title')} subtitle={t('subtitle')} />

      <ul className="mx-auto grid max-w-5xl grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {reasons.map((r) => (
          <li
            key={r.key}
            className="group flex flex-col items-center gap-3 rounded-[18px] border border-line bg-white px-4 py-6 text-center transition-shadow duration-150 hover:shadow-[0_6px_24px_-8px_rgb(12_27_47_/_0.12)]"
          >
            <span className="grid size-12 place-items-center rounded-full bg-surface transition-colors group-hover:bg-gold-100">
              <Icon name={r.icon} className="size-5 text-navy-700" strokeWidth={2.2} />
            </span>
            <span className="text-[14px] font-bold leading-snug text-navy-900">
              {r.label[locale]}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
