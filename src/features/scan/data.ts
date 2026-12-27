import 'server-only';
import { unstable_cache } from 'next/cache';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';
import type { I18nText } from '@/lib/supabase/types';

/**
 * What a stranger is allowed to know about a tag.
 *
 * Everything comes from get_public_tag, which decides in SQL what may leave
 * the database: the plate arrives already masked, and only the fields
 * tag_types.public_fields names are present at all. Nothing is filtered
 * here, because a filter in the app is one that can be forgotten.
 */

export type PublicTag =
  | { state: 'unknown' }
  | { state: 'retired' }
  | { state: 'not_activated'; type: string }
  | { state: 'paused'; type: string }
  | {
      state: 'active' | 'lost';
      type: string;
      typeName: I18nText;
      title: I18nText;
      icon: string;
      details: Record<string, string>;
      reasons: { key: string; label: I18nText; icon: string }[];
      allowMessage: boolean;
      allowCall: boolean;
      allowPhoto: boolean;
      showEmergency: boolean;
      hasMedical: boolean;
      statusMessage: string | null;
    };

type RawTag = {
  state: string;
  type?: string;
  type_name?: I18nText;
  title?: I18nText;
  icon?: string;
  details?: Record<string, string>;
  reasons?: { key: string; label: I18nText; icon: string }[];
  allow_message?: boolean;
  allow_call?: boolean;
  allow_photo?: boolean;
  show_emergency?: boolean;
  has_medical?: boolean;
  status_message?: string | null;
};

async function read(code: string): Promise<PublicTag> {
  if (!hasSupabase() || !hasServiceRole()) return { state: 'unknown' };

  const { data, error } = await adminClient().rpc('get_public_tag', { p_code: code });
  if (error) {
    console.error('[scan] get_public_tag failed', error.message);
    return { state: 'unknown' };
  }

  const raw = data as RawTag | null;
  if (!raw?.state) return { state: 'unknown' };

  switch (raw.state) {
    case 'retired':
      return { state: 'retired' };
    case 'not_activated':
      return { state: 'not_activated', type: raw.type ?? '' };
    case 'paused':
      return { state: 'paused', type: raw.type ?? '' };
    case 'active':
    case 'lost':
      return {
        state: raw.state,
        type: raw.type ?? '',
        typeName: raw.type_name ?? { ar: '', en: '' },
        title: raw.title ?? { ar: '', en: '' },
        icon: raw.icon ?? 'tag',
        details: raw.details ?? {},
        reasons: raw.reasons ?? [],
        allowMessage: raw.allow_message ?? false,
        allowCall: raw.allow_call ?? false,
        allowPhoto: raw.allow_photo ?? false,
        showEmergency: raw.show_emergency ?? true,
        hasMedical: raw.has_medical ?? false,
        statusMessage: raw.status_message ?? null,
      };
    default:
      return { state: 'unknown' };
  }
}

/**
 * Cached for a minute.
 *
 * A tag that is paused or marked lost has to start showing that quickly, so
 * the window is short; but a car blocking a driveway can be scanned a dozen
 * times in a minute by the same annoyed person, and that should cost one
 * query, not twelve.
 */
export function getPublicTag(code: string): Promise<PublicTag> {
  const key = code.toUpperCase();
  return unstable_cache(() => read(key), ['public-tag', key], {
    revalidate: 60,
    tags: [`tag:${key}`],
  })();
}
