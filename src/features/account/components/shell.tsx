'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';

/**
 * The portal's navigation.
 *
 * A row of tabs on a phone, fixed to the bottom where a thumb reaches; a
 * quiet sidebar from the large breakpoint. Five destinations at most —
 * past that a phone tab bar stops being tappable.
 */

export type NavItem = { href: string; label: string; icon: string };

/**
 * Is this the page we are on?
 *
 * /account must not light up for /account/tags, but /account/tags must
 * light up for /account/tags/ABC123.
 */
function useIsActive(locale: string) {
  const pathname = usePathname();
  return (href: string): boolean => {
    const full = `/${locale}${href}`;
    return href === '/account' ? pathname === full : pathname.startsWith(full);
  };
}

/**
 * The phone tab bar. Rendered once, at the end of the layout, because it is
 * fixed to the viewport and its position in the tree does not matter.
 */
export function AccountTabBar({ items, locale }: { items: NavItem[]; locale: string }) {
  const active = useIsActive(locale);

  return (
      <nav
        aria-label="Account"
        className="glass fixed inset-x-0 bottom-0 z-40 border-t border-line lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="mx-auto flex max-w-lg">
          {items.map((item) => {
            const on = active(item.href);
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={`/${locale}${item.href}`}
                  aria-current={on ? 'page' : undefined}
                  className={cn(
                    'flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold',
                    on ? 'text-navy-900' : 'text-ink-muted',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-8 items-center justify-center rounded-full transition-colors',
                      on ? 'bg-gold-500 text-navy-900' : 'text-ink-muted',
                    )}
                  >
                    <Icon name={item.icon} className="size-[18px]" />
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
  );
}

/** The sidebar, inside the layout's aside, which is itself desktop-only. */
export function AccountNav({ items, locale }: { items: NavItem[]; locale: string }) {
  const active = useIsActive(locale);

  return (
      <nav aria-label="Account">
        <ul className="space-y-1">
          {items.map((item) => {
            const on = active(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={`/${locale}${item.href}`}
                  aria-current={on ? 'page' : undefined}
                  className={cn(
                    'flex h-12 items-center gap-3 rounded-[14px] px-4 text-[15px] font-semibold transition-colors',
                    on
                      ? 'bg-navy-900 text-white'
                      : 'text-navy-800 hover:bg-surface',
                  )}
                >
                  <Icon
                    name={item.icon}
                    className={cn('size-[18px]', on ? 'text-gold-500' : 'text-ink-muted')}
                  />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
  );
}
