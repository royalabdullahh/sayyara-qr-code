'use client';
import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('errors');
  const tc = useTranslations('common');

  useEffect(() => {
    // The digest is what links this to the server log; the message itself
    // is never shown, because it can name internals.
    console.error('[page error]', error.digest);
  }, [error]);

  return (
    <div className="section">
      <div className="container-site max-w-md text-center">
        <h1 className="text-[26px] text-navy-900">{t('serverTitle')}</h1>
        <p className="mt-2 text-[16px] text-ink-muted">{t('serverBody')}</p>
        <Button onClick={reset} className="mt-7">
          {tc('retry')}
        </Button>
      </div>
    </div>
  );
}
