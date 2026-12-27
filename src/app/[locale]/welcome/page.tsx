import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ConsentForm } from '@/features/account/auth/consent-form';
import { currentAccount } from '@/features/account/auth/session';

/**
 * Consent, asked once after the first sign-in.
 *
 * It sits inside (account) but cannot use the group's layout guard, because
 * that guard sends anyone without consent here — which would loop. So it
 * checks the session itself and renders its own bare page.
 */
export default async function WelcomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const account = await currentAccount();
  if (!account) redirect(`/${locale}/login`);
  if (account.consented) redirect(`/${locale}/account`);

  return (
    <main className="bg-paper flex min-h-dvh items-center justify-center px-5 py-14">
      <ConsentForm locale={locale} />
    </main>
  );
}
