import { getTranslations, getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { getSettings } from '@/lib/data/catalogue';

const LINKS = [
  { key: 'about', href: '/about' },
  { key: 'contact', href: '/contact' },
  { key: 'shipping', href: '/shipping' },
  { key: 'returns', href: '/returns' },
  { key: 'privacy', href: '/privacy' },
  { key: 'terms', href: '/terms' },
  { key: 'complaints', href: '/complaints' },
] as const;

type Brand = { name?: string; cr_number?: string | null; vat_number?: string | null };
type Social = Partial<Record<'x' | 'instagram' | 'tiktok' | 'snapchat', string | null>>;

export async function Footer() {
  const t = await getTranslations('footer');
  const locale = await getLocale();
  const settings = await getSettings();
  const brand = (settings.brand ?? {}) as Brand;
  const social = (settings.social ?? {}) as Social;
  const year = new Date().getFullYear();

  const socialLinks = (
    [
      ['x', 'X'],
      ['instagram', 'Instagram'],
      ['tiktok', 'TikTok'],
      ['snapchat', 'Snapchat'],
    ] as const
  ).filter(([key]) => Boolean(social[key]));

  return (
    <footer className="bg-navy-900 text-white">
      <div className="container-site py-12 md:py-16">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo tone="white" />
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/75">
              {locale === 'ar'
                ? 'ملصقات ذكية تتيح للناس التواصل معك دون كشف رقم هاتفك.'
                : 'Smart tags that let people reach you without ever revealing your phone number.'}
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold">
              <ShieldCheck className="size-4 text-gold-500" aria-hidden />
              {t('securePayments')}
            </div>
          </div>

          <nav aria-label={t('about')}>
            <ul>
              {LINKS.slice(0, 4).map((l) => (
                <li key={l.key}>
                  <Link
                    href={l.href}
                    className="flex h-11 items-center text-[15px] text-white/75 transition-colors hover:text-gold-500"
                  >
                    {t(l.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t('terms')}>
            <ul>
              {LINKS.slice(4).map((l) => (
                <li key={l.key}>
                  <Link
                    href={l.href}
                    className="flex h-11 items-center text-[15px] text-white/75 transition-colors hover:text-gold-500"
                  >
                    {t(l.key)}
                  </Link>
                </li>
              ))}
            </ul>

            {socialLinks.length ? (
              <>
                <p className="mt-6 text-sm font-semibold text-white/50">{t('followUs')}</p>
                <ul className="mt-1 flex gap-4">
                  {socialLinks.map(([key, label]) => (
                    <li key={key}>
                      <a
                        href={social[key]!}
                        rel="noopener noreferrer me"
                        target="_blank"
                        className="flex h-11 items-center text-sm text-white/75 transition-colors hover:text-gold-500"
                      >
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-[13px] text-white/50 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {brand.name ?? 'SAYYARAQR Code'}. {t('rights')}
          </p>
          {/* Saudi commerce rules require CR and VAT numbers on the site.
              They are blank until the client fills them in Settings. */}
          {brand.cr_number || brand.vat_number ? (
            <p className="numeric flex gap-4">
              {brand.cr_number ? <span>{t('cr')} {brand.cr_number}</span> : null}
              {brand.vat_number ? <span>{t('vat')} {brand.vat_number}</span> : null}
            </p>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
