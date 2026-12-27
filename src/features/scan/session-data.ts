import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';
import type { VisitorMessage } from './visitor-thread';

/**
 * One conversation, read for the visitor who opened it.
 *
 * The caller must already have proved the cookie matches, with
 * visitorHoldsSession. Nothing here reads scanner_phone_enc.
 */

export type VisitorSession = {
  id: string;
  status: string;
  expiresAt: string;
  messages: VisitorMessage[];
  deliveryStatus: 'sent' | 'delivered' | 'read';
  closed: boolean;
  scannerMessageCount: number;
};

export async function getVisitorSession(
  sessionId: string,
): Promise<VisitorSession | null> {
  if (!hasSupabase() || !hasServiceRole()) return null;

  const db = adminClient();
  const { data: session } = await db
    .from('contact_sessions')
    .select('id, status, expires_at, delivered_at, acknowledged_at')
    .eq('id', sessionId)
    .maybeSingle<{
      id: string;
      status: string;
      expires_at: string;
      delivered_at: string | null;
      acknowledged_at: string | null;
    }>();

  if (!session) return null;

  const { data: messages } = await db
    .from('contact_messages')
    .select('id, sender, preset_key, body, created_at')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true })
    .limit(50)
    .overrideTypes<
      {
        id: number;
        sender: 'scanner' | 'owner' | 'system';
        preset_key: string | null;
        body: string | null;
        created_at: string;
      }[]
    >();

  const list: VisitorMessage[] = (messages ?? []).map((m) => ({
    id: m.id,
    sender: m.sender,
    presetKey: m.preset_key,
    body: m.body,
    createdAt: m.created_at,
  }));

  return {
    id: session.id,
    status: session.status,
    expiresAt: session.expires_at,
    messages: list,
    // "Read" means the owner opened it; "delivered" means the message
    // provider confirmed it arrived on their phone.
    deliveryStatus: session.acknowledged_at
      ? 'read'
      : session.delivered_at
        ? 'delivered'
        : 'sent',
    closed:
      ['resolved', 'expired', 'blocked'].includes(session.status) ||
      new Date(session.expires_at) < new Date(),
    scannerMessageCount: list.filter((m) => m.sender === 'scanner').length,
  };
}
