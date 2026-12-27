import type { Permission, Role } from '../auth/roles';
import { can, canAny } from '../auth/roles';

/**
 * The menu.
 *
 * Every item names the permission that opens it, and the sidebar filters
 * with can(). There is no second list of "what this role sees": the menu
 * and the page guard read the same object, so they cannot disagree.
 */

export type MenuItem = {
  /** Path after /{locale}/admin — '' is the overview itself. */
  href: string;
  /** Key under admin.nav in the message files. */
  key: string;
  icon: string;
  permission: Permission;
  /** Matches child routes too, e.g. /orders/<id>. */
  prefix?: boolean;
};

export type MenuSection = {
  key: string;
  items: readonly MenuItem[];
};

export const MENU: readonly MenuSection[] = [
  {
    key: 'main',
    items: [
      { href: '', key: 'overview', icon: 'gauge', permission: 'overview.read' },
      { href: '/orders', key: 'orders', icon: 'package', permission: 'orders.read', prefix: true },
      { href: '/tags', key: 'tags', icon: 'qr', permission: 'tags.read', prefix: true },
      { href: '/batches', key: 'batches', icon: 'printer', permission: 'tags.batch', prefix: true },
      { href: '/tag-types', key: 'tagTypes', icon: 'tag', permission: 'tagtypes.write', prefix: true },
    ],
  },
  {
    key: 'catalogue',
    items: [
      { href: '/products', key: 'products', icon: 'box', permission: 'shop.stock', prefix: true },
      { href: '/discounts', key: 'discounts', icon: 'percent', permission: 'shop.price', prefix: true },
      { href: '/zones', key: 'zones', icon: 'truck', permission: 'shop.delivery', prefix: true },
      { href: '/payments', key: 'payments', icon: 'card', permission: 'shop.delivery' },
    ],
  },
  {
    key: 'people',
    items: [
      { href: '/customers', key: 'customers', icon: 'users', permission: 'people.read', prefix: true },
      { href: '/requests', key: 'requests', icon: 'handshake', permission: 'requests.read', prefix: true },
      { href: '/tickets', key: 'tickets', icon: 'headphones', permission: 'tickets.read', prefix: true },
      { href: '/abuse', key: 'abuse', icon: 'alert', permission: 'abuse.read', prefix: true },
      { href: '/privacy-requests', key: 'privacy', icon: 'shield', permission: 'privacy.read', prefix: true },
    ],
  },
  {
    key: 'content',
    items: [
      { href: '/homepage', key: 'homepage', icon: 'layout', permission: 'content.write', prefix: true },
      { href: '/faq', key: 'faq', icon: 'help', permission: 'content.write', prefix: true },
      { href: '/blog', key: 'blog', icon: 'pen', permission: 'content.write', prefix: true },
      { href: '/reviews', key: 'reviews', icon: 'star', permission: 'reviews.moderate', prefix: true },
      { href: '/templates', key: 'templates', icon: 'message', permission: 'templates.write', prefix: true },
    ],
  },
  {
    key: 'system',
    items: [
      { href: '/reports', key: 'reports', icon: 'chart', permission: 'reports.read', prefix: true },
      { href: '/settings', key: 'settings', icon: 'settings', permission: 'settings.company', prefix: true },
      { href: '/staff', key: 'staff', icon: 'user', permission: 'staff.manage', prefix: true },
      { href: '/audit', key: 'audit', icon: 'list', permission: 'audit.read', prefix: true },
      { href: '/jobs', key: 'jobs', icon: 'refresh', permission: 'jobs.retry', prefix: true },
    ],
  },
];

/** The menu as one role sees it. Empty sections are dropped. */
export function menuFor(role: Role | null | undefined): MenuSection[] {
  return MENU.map((s) => ({ key: s.key, items: s.items.filter((i) => can(role, i.permission)) })).filter(
    (s) => s.items.length > 0,
  );
}

/** Where to send someone who has just signed in. */
export function landingFor(role: Role | null | undefined): string {
  if (can(role, 'overview.read')) return '';
  for (const section of MENU) {
    for (const item of section.items) if (can(role, item.permission)) return item.href;
  }
  return '';
}

/** The five items on the phone's bottom bar: the most used ones this role may open. */
export function bottomBarFor(role: Role | null | undefined): MenuItem[] {
  const wanted = ['overview', 'orders', 'tags', 'batches', 'customers', 'products', 'tickets'];
  const all = MENU.flatMap((s) => s.items).filter((i) => can(role, i.permission));
  const ranked = [...all].sort((a, b) => {
    const ia = wanted.indexOf(a.key);
    const ib = wanted.indexOf(b.key);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  return ranked.slice(0, 5);
}

export { can, canAny };
