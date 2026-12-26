import { getTranslations, getLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, Mail, Phone, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { Skyline } from '@/components/brand/skyline';
import { getSettings } from '@/lib/data/catalogue';

const SHOP_LINKS = [
  { key: 'products', href: '/shop', ns: 'nav' },
  { key: 'howItWorks', href: '/how-it-works', ns: 'nav' },
  { key: 'faq', href: '/faq', ns: 'nav' },
  { key: 'blog', href: '/blog', ns: 'nav' },
] as const;

const COMPANY_LINKS = [
  { key: 'about', href: '/about' },
  { key: 'contact', href: '/contact' },
  { key: 'shipping', href: '/shipping' },
  { key: 'returns', href: '/returns' },
] as const;

const LEGAL_LINKS = [
  { key: 'privacy', href: '/privacy' },
  { key: 'terms', href: '/terms' },
  { key: 'complaints', href: '/complaints' },
] as const;

type Brand = { name?: string; cr_number?: string | null; vat_number?: string | null };
type Social = Partial<Record<'x' | 'instagram' | 'tiktok' | 'snapchat', string | null>>;
type Support = { phone?: string | null; email?: string | null; hours?: string | null };

export async function Footer() {
  const t = await getTranslations('footer');
  const tn = await getTranslations('nav');
  const locale = (await getLocale()) as 'ar' | 'en';
  const settings = await getSettings();
  const brand = (settings.brand ?? {}) as Brand;
  const social = (settings.social ?? {}) as Social;
  const support = (settings.support ?? {}) as Support;
  const year = new Date().getFullYear();
  // The seed row still carries the old working title; show the real
  // brand until it is corrected in Settings.
  const brandName =
    !brand.name || brand.name.toUpperCase().startsWith('SAYARA') ? 'SAYYARAQR' : brand.name;

  const socialLinks = (
    [
      ['x', 'X'],
      ['instagram', 'Instagram'],
      ['tiktok', 'TikTok'],
      ['snapchat', 'Snapchat'],
    ] as const
  ).filter(([key]) => Boolean(social[key]));

  return (
    <footer className="relative overflow-hidden bg-navy-950 text-white">
      {/* Gradient ground with the Riyadh skyline sitting on the horizon */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(90%_70%_at_20%_0%,#152d4c_0%,#0a1728_50%,#050d19_100%)]"
      />
      <div
        aria-hidden
        className="absolute -end-20 -top-24 size-[28rem] rounded-full bg-[radial-gradient(circle,rgb(245_212_88_/_0.12),transparent_65%)] blur-3xl"
      />
      <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full text-navy-950/70" />

      <div className="container-site relative pb-10 pt-16 md:pt-20">
        <div className="grid gap-12 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Logo tone="white" />
            <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-white/60">
              {locale === 'ar'
                ? 'ملصقات ذكية تتيح للناس التواصل معك دون كشف رقم هاتفك.'
                : 'Smart tags that let people reach you without ever revealing your phone number.'}
            </p>

            {support.phone || support.email ? (
              <ul className="mt-6 space-y-2.5">
                {support.phone ? (
                  <li>
                    <a
                      href={`tel:${support.phone}`}
                      className="numeric inline-flex items-center gap-2.5 text-[14px] text-white/75 transition-colors hover:text-gold-400"
                    >
                      <Phone className="size-4 shrink-0 text-gold-500" aria-hidden />
                      {support.phone}
                    </a>
                  </li>
                ) : null}
                {support.email ? (
                  <li>
                    <a
                      href={`mailto:${support.email}`}
                      className="inline-flex items-center gap-2.5 text-[14px] text-white/75 transition-colors hover:text-gold-400"
                    >
                      <Mail className="size-4 shrink-0 text-gold-500" aria-hidden />
                      {support.email}
                    </a>
                  </li>
                ) : null}
              </ul>
            ) : null}

            <p className="glass-dark mt-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold">
              <ShieldCheck className="size-4 text-gold-500" aria-hidden />
              {t('securePayments')}
            </p>
          </div>

          <nav aria-label={tn('products')}>
            <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-white/40">
              {tn('products')}
            </h2>
            <ul className="mt-4">
              {SHOP_LINKS.map((l) => (
                <li key={l.key}>
                  <Link
                    href={l.href}
                    className="group flex h-10 items-center gap-1.5 text-[15px] text-white/70 transition-colors hover:text-gold-400"
                  >
                    {tn(l.key)}
                    <ArrowRight
                      className="flip-rtl size-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100 rtl:translate-x-1 rtl:group-hover:translate-x-0"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t('about')}>
            <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-white/40">
              {t('about')}
            </h2>
            <ul className="mt-4">
              {COMPANY_LINKS.map((l) => (
                <li key={l.key}>
                  <Link
                    href={l.href}
                    className="flex h-10 items-center text-[15px] text-white/70 transition-colors hover:text-gold-400"
                  >
                    {t(l.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t('terms')}>
            <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-white/40">
              {t('terms')}
            </h2>
            <ul className="mt-4">
              {LEGAL_LINKS.map((l) => (
                <li key={l.key}>
                  <Link
                    href={l.href}
                    className="flex h-10 items-center text-[15px] text-white/70 transition-colors hover:text-gold-400"
                  >
                    {t(l.key)}
                  </Link>
                </li>
              ))}
            </ul>

            {socialLinks.length ? (
              <ul className="mt-5 flex gap-2">
                {socialLinks.map(([key, label]) => (
                  <li key={key}>
                    <a
                      href={social[key]!}
                      rel="noopener noreferrer me"
                      target="_blank"
                      aria-label={label}
                      className="glass-dark grid size-10 place-items-center rounded-xl text-[12px] font-bold text-white/70 transition-colors hover:text-gold-400"
                    >
                      {label.slice(0, 2)}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </nav>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-6 text-[13px] text-white/45 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {brandName}. {t('rights')}
          </p>
          {/* Saudi commerce rules require CR and VAT numbers on the site.
              They stay hidden until the client fills them in Settings. */}
          {brand.cr_number || brand.vat_number ? (
            <p className="numeric flex gap-4">
              {brand.cr_number ? (
                <span>
                  {t('cr')} {brand.cr_number}
                </span>
              ) : null}
              {brand.vat_number ? (
                <span>
                  {t('vat')} {brand.vat_number}
                </span>
              ) : null}
            </p>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
