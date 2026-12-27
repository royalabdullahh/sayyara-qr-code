import { setRequestLocale } from 'next-intl/server';
import { requireAccount } from '@/features/account/auth/session';
import { SettingsForm } from '@/features/account/settings/settings-form';

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const account = await requireAccount(locale);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-navy-900">
        {locale === 'en' ? 'My account' : 'حسابي'}
      </h1>
      <SettingsForm account={account} locale={locale} />
    </div>
  );
}
