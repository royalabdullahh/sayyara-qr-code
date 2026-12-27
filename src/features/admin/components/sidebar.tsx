'use client';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';
import type { MenuSection } from '../nav/menu';
import { ROLE_LABELS, type Role } from '../auth/roles';

/**
 * The fixed navy rail.
 *
 * The sidebar does not scroll with the page: it is `fixed` and the content
 * column carries its own scrollbar, so the menu stays reachable however
 * long a table gets. On a phone it is not rendered at all — the bottom bar
 * and the drawer take over, because 240px of rail on a 390px screen leaves
 * no room for the table it is there to reach.
 */

export function Sidebar({
  locale,
  sections,
  role,
  staffName,
  staffEmail,
  onNavigate,
  className,
}: {
  locale: string;
  sections: MenuSection[];
  role: Role;
  staffName: string | null;
  staffEmail: string;
  onNavigate?: () => void;
  className?: string;
}) {
  const t = useTranslations('admin.nav');
  const pathname = usePathname();
  const base = `/${locale}/admin`;

  const isActive = (href: string, prefix?: boolean) => {
    const full = `${base}${href}`;
    if (!href) return pathname === base || pathname === `${base}/`;
    return prefix ? pathname === full || pathname.startsWith(`${full}/`) : pathname === full;
  };

  return (
    <nav
      aria-label={t('sections.main')}
      className={cn('flex h-full flex-col bg-navy-900 text-white', className)}
    >
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-gold-500 text-navy-900"
        >
          <Icon name="qr" className="size-5" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-extrabold leading-tight">SAYYARAQR</span>
          <span className="block truncate text-[11px] font-medium text-white/60">
            {ROLE_LABELS[role][locale === 'ar' ? 'ar' : 'en']}
          </span>
        </span>
      </div>

      {/* Menu — the only part that scrolls, when a role has many sections */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
        {sections.map((section) => (
          <div key={section.key} className="mb-5 last:mb-0">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-white/40">
              {t(`sections.${section.key}`)}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(item.href, item.prefix);
                return (
                  <li key={item.key}>
                    <a
                      href={`${base}${item.href}`}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group relative flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] font-semibold',
                        'transition-colors duration-150 ease-[var(--ease-out-soft)]',
                        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500',
                        active
                          ? 'bg-white/12 text-white'
                          : 'text-white/70 hover:bg-white/8 hover:text-white',
                      )}
                    >
                      {/* Gold marker: the accent, never gold text on light */}
                      <span
                        aria-hidden
                        className={cn(
                          'absolute inset-y-1.5 start-0 w-1 rounded-full bg-gold-500 transition-opacity',
                          active ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <Icon
                        name={item.icon}
                        className={cn('size-[18px] shrink-0', active ? 'text-gold-500' : 'text-white/55')}
                        strokeWidth={2}
                      />
                      <span className="truncate">{t(item.key)}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* Who is signed in */}
      <div className="border-t border-white/10 px-5 py-4">
        <p className="truncate text-[13px] font-semibold text-white/90">{staffName ?? staffEmail}</p>
        <p className="truncate text-[11px] text-white/55">{staffEmail}</p>
      </div>
    </nav>
  );
}
