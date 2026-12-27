import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { LoginForm } from '@/features/admin/auth/login-form';
import { currentStaff } from '@/features/admin/auth/require-staff';

export const metadata: Metadata = {
  title: 'Admin',
  // The back office must never appear in a search result.
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const { locale } = await params;
  const { step } = await searchParams;
  setRequestLocale(locale);

  // Someone who is already fully signed in has no business here.
  const staff = await currentStaff();
  if (staff?.mfaOk) redirect(`/${locale}/admin`);

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-navy-950 px-5 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60rem 40rem at 20% -10%, rgb(47 93 150 / .45), transparent 60%),' +
            'radial-gradient(40rem 30rem at 90% 110%, rgb(29 156 156 / .25), transparent 60%)',
        }}
      />
      <div className="relative">
        <LoginForm locale={locale} initialStep={step} />
      </div>
    </main>
  );
}
