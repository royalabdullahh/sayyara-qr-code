'use client';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';
import type { MenuItem } from '../nav/menu';

/**
 * The phone's bottom bar. Five destinations at most, each a 44px target,
 * sitting above the home indicator with safe-area padding.
 */
export function BottomBar({ locale, items }: { locale: string; items: MenuItem[] }) {
  const t = useTranslations('admin.nav');
  const pathname = usePathname();
  const base = `/${locale}/admin`;

  return (
    <nav
      aria-label={t('sections.main')}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="flex">
        {items.map((item) => {
          const full = `${base}${item.href}`;
          const active = item.href
            ? pathname === full || pathname.startsWith(`${full}/`)
            : pathname === base || pathname === `${base}/`;
          return (
            <li key={item.key} className="flex-1">
              <a
                href={full}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-2 text-[10.5px] font-semibold',
                  active ? 'text-navy-900' : 'text-ink-muted',
                )}
              >
                <span
                  className={cn(
                    'grid size-7 place-items-center rounded-[9px] transition-colors',
                    active ? 'bg-navy-900 text-gold-500' : 'text-ink-muted',
                  )}
                >
                  <Icon name={item.icon} className="size-[17px]" />
                </span>
                <span className="w-full truncate text-center leading-tight">{t(item.key)}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
