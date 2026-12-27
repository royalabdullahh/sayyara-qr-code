'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/ui/icon';
import { Wordmark } from '@/components/brand/wordmark';
import { cn } from '@/lib/utils/cn';

/**
 * The portal's navigation.
 *
 * A real fixed column on desktop — its own dark panel, pinned to the
 * inline-start edge, scrolling independently of the page. In Arabic that
 * edge is the right; in English the left. Both come free from using
 * logical properties (`start-0`, `ps-`) rather than `left`/`right`.
 *
 * On a phone it becomes a bottom tab bar instead, where a thumb reaches.
 */

export type NavItem = { href: string; label: string; icon: string };

/** The width the sidebar occupies, so the layout can leave room for it. */
export const SIDEBAR_WIDTH = '17rem';

function useIsActive(locale: string) {
  const pathname = usePathname();
  return (href: string): boolean => {
    const full = `/${locale}${href}`;
    // /account must not light up for /account/tags, but /account/tags must
    // light up for /account/tags/ABC123.
    return href === '/account' ? pathname === full : pathname.startsWith(full);
  };
}

export function Sidebar({
  items,
  secondary,
  locale,
  name,
  phone,
}: {
  items: NavItem[];
  secondary: NavItem[];
  locale: string;
  name: string | null;
  phone: string | null;
}) {
  const ar = locale !== 'en';
  const active = useIsActive(locale);

  return (
    <aside
      className="fixed inset-y-0 start-0 z-40 hidden w-[17rem] flex-col bg-navy-950 lg:flex"
      aria-label={ar ? 'القائمة' : 'Navigation'}
    >
      {/* Depth, so the panel is not a flat block of navy. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(22rem 16rem at 0% 0%, rgb(47 93 150 / .40), transparent 62%),' +
            'radial-gradient(18rem 14rem at 100% 100%, rgb(29 156 156 / .20), transparent 65%)',
        }}
      />

      <div className="relative flex min-h-0 flex-1 flex-col">
        <Link
          href={`/${locale}`}
          className="flex h-16 shrink-0 items-center px-6"
        >
          <Wordmark className="text-[17px] text-white" />
        </Link>

        {/* Only this scrolls, so the account strip below stays put. */}
        <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          <ul className="space-y-1">
            {items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} locale={locale} on={active(item.href)} />
              </li>
            ))}
          </ul>

          <div className="my-4 h-px bg-white/10" />

          <ul className="space-y-1">
            {secondary.map((item) => (
              <li key={item.href}>
                <NavLink item={item} locale={locale} on={active(item.href)} />
              </li>
            ))}
          </ul>

          <Link
            href={`/${locale}/account/activate`}
            className={cn(
              'mt-5 flex h-12 items-center justify-center gap-2 rounded-[14px]',
              'bg-gold-500 px-4 text-[15px] font-bold text-navy-900',
              'transition-colors hover:bg-gold-600',
            )}
          >
            <Icon name="qr" className="size-[18px]" />
            {ar ? 'تفعيل ملصق' : 'Activate a tag'}
          </Link>
        </nav>

        {/* Always shown, so the column has a foot. A brand-new account may
            have neither name nor number yet, which is not a reason for the
            panel to end in mid-air. */}
        <div className="shrink-0 border-t border-white/10 p-3">
          <Link
            href={`/${locale}/account/settings`}
            className="flex items-center gap-3 rounded-[12px] px-3 py-2.5 transition-colors hover:bg-white/5"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[14px] font-bold text-gold-500">
              {initial(name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold text-white">
                {name ?? (ar ? 'حسابي' : 'My account')}
              </span>
              <span dir="ltr" className="numeric block truncate text-[12px] text-white/55">
                {phone ?? (ar ? 'أكمل بياناتك' : 'Finish your details')}
              </span>
            </span>
          </Link>
        </div>

      </div>
    </aside>
  );
}

/** First letter of a name, or a neutral mark when there is none. */
function initial(name: string | null): string {
  const first = name?.trim().charAt(0);
  return first ? first.toUpperCase() : '•';
}

function NavLink({
  item,
  locale,
  on,
}: {
  item: NavItem;
  locale: string;
  on: boolean;
}) {
  return (
    <Link
      href={`/${locale}${item.href}`}
      aria-current={on ? 'page' : undefined}
      className={cn(
        'relative flex h-11 items-center gap-3 rounded-[12px] px-3 text-[15px] font-semibold',
        'transition-colors duration-150',
        on ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white',
      )}
    >
      {/* A gold marker on the inline-start edge: the clearest "you are here"
          that costs no colour contrast on the label itself. */}
      {on ? (
        <span
          aria-hidden
          className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-gold-500"
        />
      ) : null}
      <Icon
        name={item.icon}
        className={cn('size-[18px] shrink-0', on ? 'text-gold-500' : 'text-white/45')}
      />
      {item.label}
    </Link>
  );
}

/** The phone tab bar. Rendered once, fixed to the bottom of the viewport. */
export function TabBar({ items, locale }: { items: NavItem[]; locale: string }) {
  const active = useIsActive(locale);

  return (
    <nav
      aria-label="Account"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/90 backdrop-blur-xl lg:hidden"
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
