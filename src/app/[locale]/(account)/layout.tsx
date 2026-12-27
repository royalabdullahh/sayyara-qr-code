import type { Metadata } from 'next';
import Link from 'next/link';
import { setRequestLocale } from 'next-intl/server';
import { Logo } from '@/components/brand/logo';
import { Icon } from '@/components/ui/icon';
import { LanguageSwitch } from '@/components/layout/language-switch';
import { AccountNav, AccountTabBar, type NavItem } from '@/features/account/components/shell';
import { requireAccount } from '@/features/account/auth/session';
import { SignOutButton } from '@/features/account/components/sign-out';

export const metadata: Metadata = {
  // A private area has no business in a search index.
  robots: { index: false, follow: false },
};

const NAV: Record<string, NavItem[]> = {
  ar: [
    { href: '/account', label: 'الرئيسية', icon: 'layout' },
    { href: '/account/tags', label: 'ملصقاتي', icon: 'qr' },
    { href: '/account/alerts', label: 'التنبيهات', icon: 'bell' },
    { href: '/account/orders', label: 'طلباتي', icon: 'package' },
    { href: '/account/settings', label: 'حسابي', icon: 'user' },
  ],
  en: [
    { href: '/account', label: 'Home', icon: 'layout' },
    { href: '/account/tags', label: 'My tags', icon: 'qr' },
    { href: '/account/alerts', label: 'Alerts', icon: 'bell' },
    { href: '/account/orders', label: 'Orders', icon: 'package' },
    { href: '/account/settings', label: 'Account', icon: 'user' },
  ],
};

/**
 * Every page under (account) is behind this one guard, so a new page cannot
 * be added without a session check by forgetting to write one.
 */
export default async function AccountLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const account = await requireAccount(locale);
  const items = NAV[locale === 'en' ? 'en' : 'ar']!;
  const greeting = account.name?.split(' ')[0] ?? null;

  return (
    <div className="bg-paper min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur-xl">
        <div className="container-site flex h-16 items-center justify-between gap-4">
          <Link href={`/${locale}`} className="flex items-center" aria-label="SAYYARAQR">
            <Logo className="h-7" />
          </Link>
          <div className="flex items-center gap-1">
            <LanguageSwitch label={locale === 'en' ? 'عربي' : 'English'} />
            <SignOutButton
              locale={locale}
              label={locale === 'en' ? 'Sign out' : 'خروج'}
            />
          </div>
        </div>
      </header>

      <div className="container-site grid gap-8 py-6 pb-28 lg:grid-cols-[15rem_1fr] lg:py-10 lg:pb-16">
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">
            {greeting ? (
              <div className="rounded-[18px] border border-line bg-white p-4">
                <p className="text-[13px] text-ink-muted">
                  {locale === 'en' ? 'Signed in as' : 'مسجّل الدخول باسم'}
                </p>
                <p className="mt-0.5 truncate font-bold text-navy-900">{greeting}</p>
              </div>
            ) : null}
            <AccountNav items={items} locale={locale} />
            <Link
              href={`/${locale}/account/safety`}
              className="flex h-11 items-center gap-3 rounded-[14px] px-4 text-[14px] font-semibold text-navy-800 transition-colors hover:bg-surface"
            >
              <Icon name="shield" className="size-[18px] text-ink-muted" />
              {locale === 'en' ? 'Safety' : 'الأمان'}
            </Link>
            <Link
              href={`/${locale}/account/activate`}
              className="flex h-12 items-center justify-center gap-2 rounded-[14px] bg-gold-500 px-4 text-[15px] font-bold text-navy-900 transition-colors hover:bg-gold-600"
            >
              <Icon name="qr" className="size-[18px]" />
              {locale === 'en' ? 'Activate a tag' : 'تفعيل ملصق'}
            </Link>
          </div>
        </aside>

        <main className="min-w-0">{children}</main>
      </div>

      <AccountTabBar items={items} locale={locale} />
    </div>
  );
}
