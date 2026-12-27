'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { LanguageSwitch } from '@/components/layout/language-switch';
import { cn } from '@/lib/utils/cn';
import { QuickSearch } from './quick-search';
import { Sidebar } from './sidebar';
import { signOut } from '../auth/actions';
import type { MenuSection } from '../nav/menu';
import type { Role } from '../auth/roles';

export type Alert = { key: string; label: string; href: string; count: number; tone: 'danger' | 'gold' | 'teal' };

/**
 * The bar above the content: the page title on a phone, quick search,
 * what needs attention, language, and the way out.
 */
export function Topbar({
  locale,
  sections,
  role,
  staffName,
  staffEmail,
  alerts,
}: {
  locale: string;
  sections: MenuSection[];
  role: Role;
  staffName: string | null;
  staffEmail: string;
  alerts: Alert[];
}) {
  const t = useTranslations('admin.shell');
  const [drawer, setDrawer] = useState(false);
  const [bell, setBell] = useState(false);
  const [, startOut] = useTransition();
  const router = useRouter();
  const total = alerts.reduce((n, a) => n + a.count, 0);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-page/85 px-4 backdrop-blur-md md:px-6">
        {/* Phone: open the full menu */}
        <button
          type="button"
          onClick={() => setDrawer(true)}
          aria-label={t('menu')}
          className="grid size-11 shrink-0 place-items-center rounded-[12px] text-navy-900 hover:bg-surface lg:hidden"
        >
          <Icon name="list" className="size-5" />
        </button>

        <QuickSearch locale={locale} className="min-w-0 max-w-md flex-1" />

        <div className="ms-auto flex items-center gap-1">
          {/* What needs attention */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setBell((v) => !v)}
              aria-label={t('notifications')}
              aria-expanded={bell}
              className="relative grid size-11 place-items-center rounded-[12px] text-navy-900 hover:bg-surface"
            >
              <Icon name={total > 0 ? 'bell-ring' : 'bell'} className="size-5" />
              {total > 0 ? (
                <span className="numeric absolute end-1.5 top-1.5 grid min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                  {total > 99 ? '99+' : total}
                </span>
              ) : null}
            </button>

            {bell ? (
              <div className="absolute end-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-[16px] border border-line bg-white shadow-[var(--shadow-lift)]">
                {alerts.length === 0 ? (
                  <p className="px-4 py-4 text-[13px] text-ink-muted">{t('noNotifications')}</p>
                ) : (
                  <ul>
                    {alerts.map((a) => (
                      <li key={a.key}>
                        <a
                          href={`/${locale}/admin${a.href}`}
                          onClick={() => setBell(false)}
                          className="flex items-center gap-3 px-4 py-3 text-[13.5px] hover:bg-surface"
                        >
                          <span
                            aria-hidden
                            className={cn(
                              'size-2 shrink-0 rounded-full',
                              a.tone === 'danger' ? 'bg-danger' : a.tone === 'gold' ? 'bg-gold-600' : 'bg-teal',
                            )}
                          />
                          <span className="flex-1 text-navy-900">{a.label}</span>
                          <span className="numeric font-bold text-navy-700">{a.count}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>

          <LanguageSwitch
            label={locale === 'ar' ? 'EN' : 'ع'}
            className="grid size-11 place-items-center rounded-[12px] text-[13px] font-bold text-navy-900 hover:bg-surface"
          />

          <form
            action={() => {
              startOut(async () => {
                await signOut();
                router.replace(`/${locale}/admin/login`);
                router.refresh();
              });
            }}
          >
            <Button type="submit" variant="ghost" size="sm" title={t('signOut')} aria-label={t('signOut')}>
              <Icon name="back" className="size-4 flip-rtl" />
              <span className="hidden sm:inline">{t('signOut')}</span>
            </Button>
          </form>
        </div>
      </header>

      {/* Phone drawer: the same Sidebar, so there is one menu, not two */}
      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={t('close')}
            onClick={() => setDrawer(false)}
            className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 start-0 w-[82%] max-w-xs shadow-[var(--shadow-float)]">
            <Sidebar
              locale={locale}
              sections={sections}
              role={role}
              staffName={staffName}
              staffEmail={staffEmail}
              onNavigate={() => setDrawer(false)}
              className="h-full"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
