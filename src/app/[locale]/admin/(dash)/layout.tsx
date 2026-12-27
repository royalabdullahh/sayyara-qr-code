import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { requireStaff } from '@/features/admin/auth/require-staff';
import { menuFor, bottomBarFor } from '@/features/admin/nav/menu';
import { alertsFor } from '@/features/admin/nav/alerts';
import { Sidebar } from '@/features/admin/components/sidebar';
import { Topbar } from '@/features/admin/components/topbar';
import { BottomBar } from '@/features/admin/components/bottom-bar';
import { AdminProviders } from '@/features/admin/components/providers';

export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s · SAYYARAQR' },
  // The back office must never appear in a search result.
  robots: { index: false, follow: false },
};

/**
 * The shell.
 *
 * The frame is a viewport-high flex row that does not scroll: `h-dvh` with
 * `overflow-hidden` on the outer element. The rail is a fixed-width column
 * of that row, so it stays put, and the single scroll container is <main>.
 * That is what keeps the menu reachable at the bottom of a 500-row table.
 *
 * Every page under here is already past requireStaff(), but each one calls
 * it again with its own permission — the layout cannot guard the page, only
 * the frame around it.
 */
export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const staff = await requireStaff(locale);
  const sections = menuFor(staff.role);
  const bottom = bottomBarFor(staff.role);
  const alerts = await alertsFor(staff.role, locale);

  return (
    <AdminProviders>
    <div className="flex h-dvh overflow-hidden bg-page">
      {/* Fixed rail. Shrinks away under lg, where the drawer takes over. */}
      <aside className="hidden w-[248px] shrink-0 lg:block">
        <Sidebar
          locale={locale}
          sections={sections}
          role={staff.role}
          staffName={staff.name}
          staffEmail={staff.email}
          className="h-full"
        />
      </aside>

      {/* The only scrolling column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          locale={locale}
          sections={sections}
          role={staff.role}
          staffName={staff.name}
          staffEmail={staff.email}
          alerts={alerts}
        />
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {/* Bottom padding clears the phone bar; lg drops it. */}
          <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-5 md:px-6 md:pb-8 lg:pb-10">
            {children}
          </div>
        </main>
      </div>

      <BottomBar locale={locale} items={bottom} />
    </div>
    </AdminProviders>
  );
}
