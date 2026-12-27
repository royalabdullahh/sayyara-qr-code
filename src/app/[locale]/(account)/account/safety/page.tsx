import { setRequestLocale } from 'next-intl/server';
import { requireAccount } from '@/features/account/auth/session';
import { listContacts } from '@/features/account/safety/data';
import { ContactsPanel } from '@/features/account/safety/safety-panels';
import { ParkedPanel } from '@/features/account/safety/parked';

export default async function SafetyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const account = await requireAccount(locale);
  const contacts = await listContacts(account.userId);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-navy-900">
        {locale === 'en' ? 'Safety' : 'الأمان'}
      </h1>
      <ContactsPanel contacts={contacts} locale={locale} />
      <ParkedPanel locale={locale} />
    </div>
  );
}
