import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';
import type { I18nText } from '@/lib/supabase/types';

/**
 * Conversations between a scanner and the owner.
 *
 * One contact_sessions row is a conversation; the scan page is its other
 * end. Nothing here ever reads scanner_phone_enc: the owner is not supposed
 * to learn who scanned, and the surest way to keep that promise is for the
 * code that renders the owner's screen never to touch the column.
 */

export type SessionStatus =
  | 'open'
  | 'delivered'
  | 'acknowledged'
  | 'resolved'
  | 'expired'
  | 'blocked';

export type Message = {
  id: number;
  sender: 'scanner' | 'owner' | 'system';
  presetKey: string | null;
  body: string | null;
  attachmentPath: string | null;
  createdAt: string;
};

export type Conversation = {
  id: string;
  status: SessionStatus;
  reason: string;
  reasonLabel: I18nText;
  reasonIcon: string;
  isEmergency: boolean;
  tagCode: string;
  tagType: string;
  assetNickname: string | null;
  visitorHash: string | null;
  createdAt: string;
  expiresAt: string;
  acknowledgedAt: string | null;
  lastMessageAt: string;
  lastMessage: string | null;
  unread: boolean;
};

function enabled(): boolean {
  return hasSupabase() && hasServiceRole();
}

export async function listConversations(
  ownerId: string,
  cursor?: string,
  limit = 20,
): Promise<{ rows: Conversation[]; nextCursor: string | null }> {
  if (!enabled()) return { rows: [], nextCursor: null };

  const db = adminClient();
  let query = db
    .from('contact_sessions')
    .select(
      'id, tag_id, status, reason, visitor_hash, created_at, expires_at, acknowledged_at',
    )
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false })
    .limit(limit + 1);

  if (cursor) query = query.lt('created_at', cursor);

  const { data } = await query.overrideTypes<
    {
      id: string;
      tag_id: string;
      status: SessionStatus;
      reason: string;
      visitor_hash: string | null;
      created_at: string;
      expires_at: string;
      acknowledged_at: string | null;
    }[]
  >();

  const all = data ?? [];
  const page = all.slice(0, limit);
  if (!page.length) return { rows: [], nextCursor: null };

  const [{ data: reasons }, { data: tags }, { data: messages }] = await Promise.all([
    db
      .from('contact_reasons')
      .select('key, label, icon, is_emergency')
      .in('key', [...new Set(page.map((s) => s.reason))])
      .overrideTypes<
        { key: string; label: I18nText; icon: string; is_emergency: boolean }[]
      >(),
    db
      .from('tags')
      .select('id, code, type, asset_id')
      .in('id', [...new Set(page.map((s) => s.tag_id))])
      .overrideTypes<{ id: string; code: string; type: string; asset_id: string | null }[]>(),
    db
      .from('contact_messages')
      .select('session_id, sender, preset_key, body, created_at')
      .in('session_id', page.map((s) => s.id))
      .order('created_at', { ascending: false })
      .overrideTypes<
        {
          session_id: string;
          sender: Message['sender'];
          preset_key: string | null;
          body: string | null;
          created_at: string;
        }[]
      >(),
  ]);

  const assetIds = [...new Set((tags ?? []).map((t) => t.asset_id).filter(Boolean))] as string[];
  const { data: assets } = assetIds.length
    ? await db
        .from('assets')
        .select('id, nickname')
        .in('id', assetIds)
        .overrideTypes<{ id: string; nickname: string }[]>()
    : { data: [] as { id: string; nickname: string }[] };

  const reasonByKey = new Map((reasons ?? []).map((r) => [r.key, r]));
  const tagById = new Map((tags ?? []).map((t) => [t.id, t]));
  const assetById = new Map((assets ?? []).map((a) => [a.id, a]));

  // Newest message per session, from the already-sorted list.
  type LastMessage = {
    session_id: string;
    sender: Message['sender'];
    preset_key: string | null;
    body: string | null;
    created_at: string;
  };
  const latest = new Map<string, LastMessage>();
  for (const m of messages ?? []) {
    if (!latest.has(m.session_id)) latest.set(m.session_id, m);
  }

  const rows: Conversation[] = page.map((s) => {
    const tag = tagById.get(s.tag_id);
    const reason = reasonByKey.get(s.reason);
    const last = latest.get(s.id);
    const asset = tag?.asset_id ? assetById.get(tag.asset_id) : undefined;

    return {
      id: s.id,
      status: s.status,
      reason: s.reason,
      reasonLabel: reason?.label ?? { ar: s.reason, en: s.reason },
      reasonIcon: reason?.icon ?? 'message',
      isEmergency: reason?.is_emergency ?? false,
      tagCode: tag?.code ?? '',
      tagType: tag?.type ?? '',
      assetNickname: asset?.nickname ?? null,
      visitorHash: s.visitor_hash,
      createdAt: s.created_at,
      expiresAt: s.expires_at,
      acknowledgedAt: s.acknowledged_at,
      lastMessageAt: last?.created_at ?? s.created_at,
      lastMessage: last?.body ?? null,
      // "Unread" means the owner has not opened it, which is what
      // acknowledged_at records — there is no per-message read flag.
      unread: !s.acknowledged_at && s.status !== 'resolved' && s.status !== 'expired',
    };
  });

  return {
    rows,
    nextCursor: all.length > limit ? (page.at(-1)?.created_at ?? null) : null,
  };
}

export type ConversationDetail = Conversation & { messages: Message[] };

/** One conversation, only if this person owns the tag it belongs to. */
export async function getConversation(
  ownerId: string,
  sessionId: string,
): Promise<ConversationDetail | null> {
  if (!enabled()) return null;

  const db = adminClient();
  const { data: session } = await db
    .from('contact_sessions')
    .select('id, tag_id, status, reason, visitor_hash, created_at, expires_at, acknowledged_at')
    .eq('id', sessionId)
    .eq('owner_id', ownerId)
    .maybeSingle()
    .overrideTypes<{
      id: string;
      tag_id: string;
      status: SessionStatus;
      reason: string;
      visitor_hash: string | null;
      created_at: string;
      expires_at: string;
      acknowledged_at: string | null;
    } | null>();

  if (!session) return null;

  const [{ data: messages }, { data: tag }, { data: reason }] = await Promise.all([
    db
      .from('contact_messages')
      .select('id, sender, preset_key, body, attachment_path, created_at')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(200)
      .overrideTypes<
        {
          id: number;
          sender: Message['sender'];
          preset_key: string | null;
          body: string | null;
          attachment_path: string | null;
          created_at: string;
        }[]
      >(),
    db
      .from('tags')
      .select('code, type, asset_id')
      .eq('id', session.tag_id)
      .maybeSingle()
      .overrideTypes<{ code: string; type: string; asset_id: string | null } | null>(),
    db
      .from('contact_reasons')
      .select('label, icon, is_emergency')
      .eq('key', session.reason)
      .maybeSingle()
      .overrideTypes<{ label: I18nText; icon: string; is_emergency: boolean } | null>(),
  ]);

  const { data: asset } = tag?.asset_id
    ? await db
        .from('assets')
        .select('nickname')
        .eq('id', tag.asset_id)
        .maybeSingle()
        .overrideTypes<{ nickname: string } | null>()
    : { data: null };

  const list = (messages ?? []).map((m) => ({
    id: m.id,
    sender: m.sender,
    presetKey: m.preset_key,
    body: m.body,
    attachmentPath: m.attachment_path,
    createdAt: m.created_at,
  }));

  return {
    id: session.id,
    status: session.status,
    reason: session.reason,
    reasonLabel: reason?.label ?? { ar: session.reason, en: session.reason },
    reasonIcon: reason?.icon ?? 'message',
    isEmergency: reason?.is_emergency ?? false,
    tagCode: tag?.code ?? '',
    tagType: tag?.type ?? '',
    assetNickname: asset?.nickname ?? null,
    visitorHash: session.visitor_hash,
    createdAt: session.created_at,
    expiresAt: session.expires_at,
    acknowledgedAt: session.acknowledged_at,
    lastMessageAt: list.at(-1)?.createdAt ?? session.created_at,
    lastMessage: list.at(-1)?.body ?? null,
    unread: false,
    messages: list,
  };
}

/** How many conversations still want the owner's attention. */
export async function countUnread(ownerId: string): Promise<number> {
  if (!enabled()) return 0;
  const { count } = await adminClient()
    .from('contact_sessions')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', ownerId)
    .is('acknowledged_at', null)
    .in('status', ['open', 'delivered']);
  return count ?? 0;
}
