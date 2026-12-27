import 'server-only';
import { z } from 'zod';
import { audit, fail, ok, type ActionResult } from '@/lib/action';
import { assertStaff, StaffError, type Staff } from './require-staff';
import type { Permission } from './roles';

export { fail, ok };
export type { ActionResult };

/**
 * An admin action: checks the permission, validates the input, runs it, and
 * writes an audit row.
 *
 * The permission is a required argument rather than an option, so there is no
 * way to write an admin action that forgets to state who may call it.
 */
export function adminAction<I extends z.ZodTypeAny, O>(opts: {
  permission: Permission;
  input: I;
  /** What to call this in audit_logs. Defaults to the permission name. */
  name?: string;
  /** The entity the audit row points at, from the parsed input. */
  entity?: (input: z.infer<I>) => { entity: string; entityId?: string };
  handler: (input: z.infer<I>, staff: Staff) => Promise<ActionResult<O>>;
}) {
  return async (raw: unknown): Promise<ActionResult<O>> => {
    let staff: Staff;
    try {
      staff = await assertStaff(opts.permission);
    } catch (e) {
      if (e instanceof StaffError) return fail(e.code);
      throw e;
    }

    const parsed = opts.input.safeParse(raw);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      return fail(first?.message ?? 'invalid_input', first?.path.join('.'));
    }

    let result: ActionResult<O>;
    try {
      result = await opts.handler(parsed.data, staff);
    } catch (e) {
      // The message can name a table or a constraint; it stays on the server.
      console.error(`[admin:${opts.name ?? opts.permission}] unhandled`, e);
      return fail('server_error');
    }

    // Only successful changes are audited as changes. A refused attempt is
    // interesting too, but it belongs to the caller's story, not the entity's.
    if (result.ok) {
      const target = opts.entity?.(parsed.data);
      await audit({
        action: opts.name ?? opts.permission,
        entity: target?.entity ?? 'admin',
        entityId: target?.entityId,
        actorId: staff.userId,
        changes: redact(parsed.data),
      });
    }
    return result;
  };
}

/**
 * Keeps secrets out of the audit log. The log is read by super admins long
 * after the fact, and a PIN or password written there would outlive its use.
 */
const SECRET = /^(pin|password|secret|token|key|otp|code_verifier)$/i;

function redact(value: unknown, depth = 0): Record<string, unknown> {
  if (depth > 4 || typeof value !== 'object' || value === null) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    if (SECRET.test(k)) out[k] = '[redacted]';
    else if (typeof v === 'string' && v.length > 500) out[k] = `${v.slice(0, 500)}…`;
    else if (Array.isArray(v)) out[k] = v.length > 50 ? `[${v.length} items]` : v;
    else if (typeof v === 'object' && v !== null) out[k] = redact(v, depth + 1);
    else out[k] = v;
  }
  return out;
}
