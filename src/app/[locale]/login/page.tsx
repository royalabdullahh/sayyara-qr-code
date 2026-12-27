import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { LoginForm } from '@/features/account/auth/login-form';
import { AsideArt } from '@/features/account/auth/aside-art';
import { LanguageSwitch } from '@/components/layout/language-switch';
import { Icon } from '@/components/ui/icon';
import { currentAccount } from '@/features/account/auth/session';
import { isInternalPath } from '@/features/account/auth/internal-path';

export const metadata: Metadata = {
  title: 'تسجيل الدخول',
  robots: { index: false, follow: false },
};

/**
 * Sign-in.
 *
 * Two panels on a wide screen: the product on one side, the form on the
 * other. On a phone the artwork is dropped entirely rather than squeezed
 * above the form, because someone signing in on a phone wants the field,
 * not a picture.
 */
export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  const { next } = await searchParams;
  setRequestLocale(locale);

  const account = await currentAccount();
  if (account) {
    redirect(next && isInternalPath(next) ? next : `/${locale}/account`);
  }

  const ar = locale !== 'en';

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr] xl:grid-cols-[1.15fr_1fr]">
      <AsideArt locale={locale} />

      {/* Its own ground rather than bg-paper: that utility's blooms are
          placed for a full-width page and all but vanish in one column. */}
      <main
        className="relative flex flex-col"
        style={{
          backgroundColor: 'var(--color-page)',
          backgroundImage:
            'radial-gradient(32rem 24rem at 108% -5%, rgb(245 212 88 / .30), transparent 60%),' +
            'radial-gradient(30rem 26rem at -12% 92%, rgb(47 93 150 / .26), transparent 60%),' +
            'radial-gradient(22rem 18rem at 95% 95%, rgb(29 156 156 / .14), transparent 62%)',
        }}
      >
        <div className="flex items-center justify-between p-5 md:px-8">
          <Link
            href={`/${locale}`}
            className="flex h-11 items-center gap-1.5 text-[14px] font-semibold text-navy-700 transition-colors hover:text-navy-900"
          >
            <Icon name="back" className="flip-rtl size-4" />
            {ar ? 'الموقع' : 'Site'}
          </Link>
          <LanguageSwitch label={ar ? 'English' : 'عربي'} />
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-16">
          <LoginForm
            locale={locale}
            next={next && isInternalPath(next) ? next : undefined}
            isDev={process.env.NODE_ENV !== 'production'}
          />
        </div>

        <p className="px-5 pb-6 text-center text-[13px] text-ink-muted md:px-8">
          {ar ? (
            <>
              بالمتابعة فأنت توافق على{' '}
              <Link href={`/${locale}/terms`} className="font-semibold text-navy-600 underline underline-offset-4">
                الشروط
              </Link>{' '}
              و
              <Link href={`/${locale}/privacy`} className="font-semibold text-navy-600 underline underline-offset-4">
                سياسة الخصوصية
              </Link>
              .
            </>
          ) : (
            <>
              By continuing you accept our{' '}
              <Link href={`/${locale}/terms`} className="font-semibold text-navy-600 underline underline-offset-4">
                terms
              </Link>{' '}
              and{' '}
              <Link href={`/${locale}/privacy`} className="font-semibold text-navy-600 underline underline-offset-4">
                privacy policy
              </Link>
              .
            </>
          )}
        </p>
      </main>
    </div>
  );
}
