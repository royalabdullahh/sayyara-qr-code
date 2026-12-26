import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';

export default async function NotFound() {
  const t = await getTranslations('errors');
  return (
    <div className="section">
      <div className="container-site max-w-md text-center">
        <p className="numeric text-[72px] font-extrabold leading-none text-gold-500">404</p>
        <h1 className="mt-3 text-[26px] text-navy-900">{t('notFoundTitle')}</h1>
        <p className="mt-2 text-[16px] text-ink-muted">{t('notFoundBody')}</p>
        <Button asChild className="mt-7">
          <Link href="/">{t('goHome')}</Link>
        </Button>
      </div>
    </div>
  );
}
