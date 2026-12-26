'use server';
import { z } from 'zod';
import { action, fail, ok, verifyTurnstile } from '@/lib/action';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';
import { toE164Saudi } from '@/lib/utils/phone';

/** Saves a contact message as a support ticket. */
export const sendContact = action({
  input: z.object({
    name: z.string().trim().min(2).max(120),
    phone: z.string().trim().optional().or(z.literal('')),
    email: z.string().trim().email().optional().or(z.literal('')),
    topic: z.string().trim().min(2).max(60),
    message: z.string().trim().min(10).max(3000),
    turnstileToken: z.string().optional(),
  }),
  limit: { requests: 5, windowMs: 10 * 60_000, name: 'contact' },
  handler: async (input) => {
    if (!(await verifyTurnstile(input.turnstileToken))) return fail('captcha_failed');
    if (!input.phone && !input.email) return fail('required', 'email');

    const phone = input.phone ? toE164Saudi(input.phone) : null;
    if (input.phone && !phone) return fail('invalid_phone', 'phone');

    if (!hasSupabase() || !hasServiceRole()) return fail('unavailable');

    const { error } = await adminClient().from('support_tickets').insert({
      name: input.name,
      phone_e164: phone,
      email: input.email || null,
      topic: input.topic,
      message: input.message,
    });
    if (error) return fail('server_error');
    return ok({ sent: true });
  },
});

/** Bulk and partner enquiries both land in bulk_inquiries. */
export const sendBulkInquiry = action({
  input: z.object({
    kind: z.enum(['bulk', 'partner']).default('bulk'),
    company: z.string().trim().min(2).max(120),
    contactName: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(6),
    email: z.string().trim().email().optional().or(z.literal('')),
    tagType: z.string().trim().max(30).optional().or(z.literal('')),
    quantity: z.number().int().positive().max(100000).optional(),
    message: z.string().trim().max(2000).optional().or(z.literal('')),
    turnstileToken: z.string().optional(),
  }),
  limit: { requests: 5, windowMs: 10 * 60_000, name: 'bulk' },
  handler: async (input) => {
    if (!(await verifyTurnstile(input.turnstileToken))) return fail('captcha_failed');

    const phone = toE164Saudi(input.phone);
    if (!phone) return fail('invalid_phone', 'phone');

    if (!hasSupabase() || !hasServiceRole()) return fail('unavailable');

    const { error } = await adminClient().from('bulk_inquiries').insert({
      kind: input.kind,
      company: input.company,
      contact_name: input.contactName,
      phone_e164: phone,
      email: input.email || null,
      tag_type: input.tagType || null,
      quantity: input.quantity ?? null,
      message: input.message || null,
    });
    if (error) return fail('server_error');
    return ok({ sent: true });
  },
});
