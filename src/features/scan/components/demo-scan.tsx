'use client';
import { ScanPage } from './scan-page';
import type { Reason } from './reason-grid';
import type { I18nText } from '@/lib/supabase/types';

/**
 * A fully working scan page against a sample tag. Nothing is sent: the
 * send resolves after a short pause so the flow feels real without
 * alerting anyone.
 */
export function DemoScan({
  title,
  icon,
  reasons,
}: {
  title: I18nText;
  icon: string;
  reasons: Reason[];
}) {
  return (
    <ScanPage
      demo
      target={{
        title,
        icon,
        details: {
          make: 'Toyota',
          model: 'Land Cruiser',
          colour: 'White',
          plate_masked: '••47',
          plate_letters_en: 'RSK',
        },
        reasons,
        allowMessage: true,
        allowPhoto: true,
      }}
      onSend={async () => {
        await new Promise((r) => setTimeout(r, 900));
      }}
    />
  );
}
