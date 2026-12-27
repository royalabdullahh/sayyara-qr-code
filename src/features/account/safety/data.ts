import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';
import { maskPhone } from '@/lib/utils/phone';

/** Emergency contacts and reminders, for the owner who created them. */

export type Contact = {
  id: string;
  name: string;
  relation: string | null;
  phoneMasked: string;
  priority: number;
  getsNormalAlerts: boolean;
  /** 'agreed' once they confirmed, 'waiting' before, 'left' after opting out. */
  state: 'agreed' | 'waiting' | 'left';
};

export type Reminder = {
  id: string;
  assetId: string;
  assetName: string;
  kind: string;
  dueOn: string;
  doneAt: string | null;
};

function enabled(): boolean {
  return hasSupabase() && hasServiceRole();
}

export async function listContacts(ownerId: string): Promise<Contact[]> {
  if (!enabled()) return [];

  const { data } = await adminClient()
    .from('emergency_contacts')
    .select('id, name, relation, phone_e164, priority, gets_normal_alerts, verified_at, opted_out_at')
    .eq('owner_id', ownerId)
    .order('priority')
    .overrideTypes<
      {
        id: string;
        name: string;
        relation: string | null;
        phone_e164: string;
        priority: number;
        gets_normal_alerts: boolean;
        verified_at: string | null;
        opted_out_at: string | null;
      }[]
    >();

  return (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    relation: c.relation,
    // Even their own list shows the number masked: the owner typed it, so
    // they know it, and a shoulder-surfer on a bus does not need it.
    phoneMasked: maskPhone(c.phone_e164),
    priority: c.priority,
    getsNormalAlerts: c.gets_normal_alerts,
    state: c.opted_out_at ? 'left' : c.verified_at ? 'agreed' : 'waiting',
  }));
}

export async function listReminders(ownerId: string): Promise<Reminder[]> {
  if (!enabled()) return [];

  const db = adminClient();
  const { data } = await db
    .from('reminders')
    .select('id, asset_id, kind, due_on, done_at')
    .eq('owner_id', ownerId)
    .order('due_on')
    .overrideTypes<
      {
        id: string;
        asset_id: string;
        kind: string;
        due_on: string;
        done_at: string | null;
      }[]
    >();

  if (!data?.length) return [];

  const { data: assets } = await db
    .from('assets')
    .select('id, nickname')
    .in('id', [...new Set(data.map((r) => r.asset_id))])
    .eq('owner_id', ownerId)
    .overrideTypes<{ id: string; nickname: string }[]>();

  const byId = new Map((assets ?? []).map((a) => [a.id, a.nickname]));

  return data.map((r) => ({
    id: r.id,
    assetId: r.asset_id,
    assetName: byId.get(r.asset_id) ?? '',
    kind: r.kind,
    dueOn: r.due_on,
    doneAt: r.done_at,
  }));
}
