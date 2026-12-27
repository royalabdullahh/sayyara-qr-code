import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { LanguageSwitch } from '@/components/layout/language-switch';
import { Wordmark } from '@/components/brand/wordmark';
import { Sidebar, TabBar, type NavItem } from '@/features/account/components/sidebar';
import { SignOutButton } from '@/features/account/components/sign-out';
import { requireAccount } from '@/features/account/auth/session';
import { formatSaudiMobile } from '@/lib/utils/phone';

export const metadata: Metadata = {
  // A private area has no business in a search index.
  robots: { index: false, follow: false },
};

/** The five that fit a phone tab bar. More than five stops being tappable. */
const MAIN: Record<string, NavItem[]> = {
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

/** Desktop only, below the divider. Reached from Account on a phone. */
const SECONDARY: Record<string, NavItem[]> = {
  ar: [{ href: '/account/safety', label: 'الأمان', icon: 'shield' }],
  en: [{ href: '/account/safety', label: 'Safety', icon: 'shield' }],
};

/**
 * Every page under (account) is behind this one guard, so a new page cannot
 * be added without a session check by forgetting to write one.
 *
 * The frame is a fixed sidebar on the inline-start edge and a fixed header
 * beside it. Both are positioned with logical properties, so the whole
 * thing mirrors in Arabic without a second set of rules.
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
  const ar = locale !== 'en';
  const lang = ar ? 'ar' : 'en';

  return (
    <div className="min-h-dvh bg-page">
      <Sidebar
        items={MAIN[lang]!}
        secondary={SECONDARY[lang]!}
        locale={locale}
        name={account.name}
        phone={account.phone ? formatSaudiMobile(account.phone) : null}
      />

      {/* Leaves room for the fixed column. ps- is the start edge, which is
          the right in Arabic and the left in English. */}
      <div className="lg:ps-[17rem]">
        <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-4 px-5 md:px-8">
            {/* The mark is in the sidebar on desktop, so it only shows here
                on a phone, where there is no sidebar. */}
            <Wordmark accent="navy" className="text-[16px] text-navy-900 lg:hidden" />
            <span className="hidden lg:block" />

            <div className="flex items-center gap-1">
              <LanguageSwitch label={ar ? 'English' : 'عربي'} />
              <SignOutButton locale={locale} label={ar ? 'خروج' : 'Sign out'} />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[72rem] px-5 pb-28 pt-6 md:px-8 md:pt-8 lg:pb-14">
          {children}
        </main>
      </div>

      <TabBar items={MAIN[lang]!} locale={locale} />
    </div>
  );
}
