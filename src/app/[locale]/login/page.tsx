import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { LoginForm } from '@/features/account/auth/login-form';
import { currentAccount, isInternalPath } from '@/features/account/auth/session';

export const metadata: Metadata = {
  title: 'تسجيل الدخول',
  robots: { index: false, follow: false },
};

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

  // Already signed in: go where they were headed, or home.
  const account = await currentAccount();
  if (account) {
    redirect(next && isInternalPath(next) ? next : `/${locale}/account`);
  }

  return (
    <main className="bg-paper flex min-h-dvh items-center justify-center px-5 py-16">
      <LoginForm
        locale={locale}
        next={next && isInternalPath(next) ? next : undefined}
        isDev={process.env.NODE_ENV !== 'production'}
      />
    </main>
  );
}
