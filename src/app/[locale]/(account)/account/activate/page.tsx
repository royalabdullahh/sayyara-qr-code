import { setRequestLocale } from 'next-intl/server';
import { ActivateWizard } from '@/features/account/tags/activate-wizard';
import { getTagTypes } from '@/features/account/tags/types';

export default async function ActivatePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const { locale } = await params;
  const { code } = await searchParams;
  setRequestLocale(locale);

  const types = await getTagTypes();

  return (
    <ActivateWizard
      locale={locale}
      types={types}
      // Arriving from a scan of a tag that is not yet activated.
      initialCode={code?.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 16)}
    />
  );
}
