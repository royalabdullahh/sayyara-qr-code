/**
 * Who may do what.
 *
 * One object, read by the menu, by requireStaff() and by every action, so a
 * role can never be offered something in the menu that the action refuses.
 * The roles themselves come from the staff_role enum in the database.
 */

export const ROLES = [
  'super_admin',
  'operations',
  'support',
  'content',
  'finance',
] as const;

export type Role = (typeof ROLES)[number];

/** Every distinct thing a staff member can do. */
export const PERMISSIONS = {
  'overview.read': ['operations', 'support', 'content', 'finance'],

  'orders.read': ['operations', 'support', 'finance'],
  'orders.fulfil': ['operations'],
  'orders.cancel': ['operations', 'finance'],

  'tags.read': ['operations', 'support'],
  'tags.batch': ['operations'],
  'tags.manage': ['operations', 'support'],
  'tagtypes.write': ['operations', 'content'],

  'shop.stock': ['operations'],
  'shop.price': ['finance'],
  'shop.delivery': ['operations', 'finance'],

  'people.read': ['operations', 'support'],
  'people.reveal': ['operations', 'support'],
  'requests.read': ['operations', 'support'],
  'tickets.read': ['support'],
  'abuse.read': ['operations', 'support'],
  'privacy.read': ['support'],

  'content.write': ['content'],
  'reviews.moderate': ['support', 'content'],
  'templates.write': ['support', 'content'],

  'reports.read': ['operations', 'finance'],
  'settings.company': ['finance'],
  'settings.system': [],
  'staff.manage': [],
  'audit.read': [],
  'jobs.retry': ['operations'],
} as const satisfies Record<string, readonly Exclude<Role, 'super_admin'>[]>;

export type Permission = keyof typeof PERMISSIONS;

/**
 * super_admin is not listed against any permission on purpose: it is granted
 * here instead, in one place, exactly as public.is_staff() does it in SQL.
 */
export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  if (role === 'super_admin') return true;
  return (PERMISSIONS[permission] as readonly string[]).includes(role);
}

/** True if the role may do at least one of these. Used for menu sections. */
export function canAny(role: Role | null | undefined, permissions: readonly Permission[]): boolean {
  return permissions.some((p) => can(role, p));
}

export const ROLE_LABELS: Record<Role, { ar: string; en: string }> = {
  super_admin: { ar: 'مدير عام', en: 'Super admin' },
  operations: { ar: 'العمليات', en: 'Operations' },
  support: { ar: 'الدعم', en: 'Support' },
  content: { ar: 'المحتوى', en: 'Content' },
  finance: { ar: 'المالية', en: 'Finance' },
};
