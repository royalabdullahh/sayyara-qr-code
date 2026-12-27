import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';
import type { I18nText } from '@/lib/supabase/types';

/**
 * Reads for the portal.
 *
 * Every function here takes an ownerId and filters on it. adminClient()
 * bypasses RLS, so that filter is the only thing standing between one
 * customer and another's data — it is never optional and never derived
 * from anything the browser sent.
 */

export type OwnedTag = {
  id: string;
  code: string;
  type: string;
  typeName: I18nText;
  icon: string;
  status: 'generated' | 'printed' | 'sold' | 'active' | 'paused' | 'lost' | 'retired';
  scanCount: number;
  lastScannedAt: string | null;
  activatedAt: string | null;
  asset: {
    id: string;
    nickname: string;
    make: string | null;
    model: string | null;
    colour: string | null;
    details: string | null;
    plateDigits: string | null;
    plateLettersEn: string | null;
  } | null;
  settings: {
    allowMessage: boolean;
    allowCall: boolean;
    allowPhoto: boolean;
    quietFrom: string | null;
    quietTo: string | null;
    statusMessage: string | null;
    statusUntil: string | null;
    showEmergency: boolean;
    showMedical: boolean;
  } | null;
};

type TagRow = {
  id: string;
  code: string;
  type: string;
  status: OwnedTag['status'];
  scan_count: number;
  last_scanned_at: string | null;
  activated_at: string | null;
  asset_id: string | null;
};

const TAG_COLUMNS = 'id, code, type, status, scan_count, last_scanned_at, activated_at, asset_id';

function enabled(): boolean {
  return hasSupabase() && hasServiceRole();
}

export async function listTags(ownerId: string): Promise<OwnedTag[]> {
  if (!enabled()) return [];

  const db = adminClient();
  const { data: tags } = await db
    .from('tags')
    .select(TAG_COLUMNS)
    .eq('owner_id', ownerId)
    .order('activated_at', { ascending: false, nullsFirst: false })
    .limit(100)
    .overrideTypes<TagRow[]>();

  if (!tags?.length) return [];
  return hydrate(db, tags);
}

/** One tag, and only if this person owns it. */
export async function getTag(ownerId: string, code: string): Promise<OwnedTag | null> {
  if (!enabled()) return null;

  const db = adminClient();
  const { data: tag } = await db
    .from('tags')
    .select(TAG_COLUMNS)
    .eq('code', code.toUpperCase())
    .eq('owner_id', ownerId)
    .maybeSingle()
    .overrideTypes<TagRow | null>();

  if (!tag) return null;
  return (await hydrate(db, [tag]))[0] ?? null;
}

/** Joins types, assets and settings in three queries rather than per row. */
async function hydrate(
  db: ReturnType<typeof adminClient>,
  rows: TagRow[],
): Promise<OwnedTag[]> {
  const assetIds = [...new Set(rows.map((r) => r.asset_id).filter(Boolean))] as string[];
  const typeKeys = [...new Set(rows.map((r) => r.type))];
  const tagIds = rows.map((r) => r.id);

  const [{ data: types }, assets, { data: settings }] = await Promise.all([
    db
      .from('tag_types')
      .select('key, name, icon')
      .in('key', typeKeys)
      .overrideTypes<{ key: string; name: I18nText; icon: string }[]>(),
    assetIds.length
      ? db
          .from('assets')
          .select('id, nickname, make, model, colour, details, plate_digits, plate_letters_en')
          .in('id', assetIds)
          .overrideTypes<
            {
              id: string;
              nickname: string;
              make: string | null;
              model: string | null;
              colour: string | null;
              details: string | null;
              plate_digits: string | null;
              plate_letters_en: string | null;
            }[]
          >()
      : Promise.resolve({ data: [] as never[] }),
    db
      .from('tag_settings')
      .select(
        'tag_id, allow_message, allow_call, allow_photo, quiet_from, quiet_to, status_message, status_until, show_emergency, show_medical',
      )
      .in('tag_id', tagIds)
      .overrideTypes<
        {
          tag_id: string;
          allow_message: boolean;
          allow_call: boolean;
          allow_photo: boolean;
          quiet_from: string | null;
          quiet_to: string | null;
          status_message: string | null;
          status_until: string | null;
          show_emergency: boolean;
          show_medical: boolean;
        }[]
      >(),
  ]);

  const typeByKey = new Map((types ?? []).map((t) => [t.key, t]));
  const assetById = new Map((assets.data ?? []).map((a) => [a.id, a]));
  const settingsByTag = new Map((settings ?? []).map((s) => [s.tag_id, s]));

  return rows.map((r) => {
    const type = typeByKey.get(r.type);
    const asset = r.asset_id ? assetById.get(r.asset_id) : undefined;
    const s = settingsByTag.get(r.id);

    return {
      id: r.id,
      code: r.code,
      type: r.type,
      typeName: type?.name ?? { ar: r.type, en: r.type },
      icon: type?.icon ?? 'tag',
      status: r.status,
      scanCount: r.scan_count,
      lastScannedAt: r.last_scanned_at,
      activatedAt: r.activated_at,
      asset: asset
        ? {
            id: asset.id,
            nickname: asset.nickname,
            make: asset.make,
            model: asset.model,
            colour: asset.colour,
            details: asset.details,
            plateDigits: asset.plate_digits,
            plateLettersEn: asset.plate_letters_en,
          }
        : null,
      settings: s
        ? {
            allowMessage: s.allow_message,
            allowCall: s.allow_call,
            allowPhoto: s.allow_photo,
            quietFrom: s.quiet_from,
            quietTo: s.quiet_to,
            statusMessage: s.status_message,
            statusUntil: s.status_until,
            showEmergency: s.show_emergency,
            showMedical: s.show_medical,
          }
        : null,
    };
  });
}

export type OwnedAsset = {
  id: string;
  type: string;
  nickname: string;
  make: string | null;
  model: string | null;
  colour: string | null;
  details: string | null;
  plateDigits: string | null;
  plateLettersEn: string | null;
  tagCount: number;
};

export async function listAssets(ownerId: string): Promise<OwnedAsset[]> {
  if (!enabled()) return [];
  const db = adminClient();

  const { data } = await db
    .from('assets')
    .select('id, type, nickname, make, model, colour, details, plate_digits, plate_letters_en')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false })
    .overrideTypes<
      {
        id: string;
        type: string;
        nickname: string;
        make: string | null;
        model: string | null;
        colour: string | null;
        details: string | null;
        plate_digits: string | null;
        plate_letters_en: string | null;
      }[]
    >();

  if (!data?.length) return [];

  const { data: tags } = await db
    .from('tags')
    .select('asset_id')
    .eq('owner_id', ownerId)
    .in('asset_id', data.map((a) => a.id))
    .overrideTypes<{ asset_id: string | null }[]>();

  const counts = new Map<string, number>();
  for (const t of tags ?? []) {
    if (t.asset_id) counts.set(t.asset_id, (counts.get(t.asset_id) ?? 0) + 1);
  }

  return data.map((a) => ({
    id: a.id,
    type: a.type,
    nickname: a.nickname,
    make: a.make,
    model: a.model,
    colour: a.colour,
    details: a.details,
    plateDigits: a.plate_digits,
    plateLettersEn: a.plate_letters_en,
    tagCount: counts.get(a.id) ?? 0,
  }));
}

export type ScanRow = {
  id: string;
  createdAt: string;
  device: string | null;
  city: string | null;
  country: string | null;
};

/** Scan history, newest first, with a cursor for the next page. */
export async function listScans(
  ownerId: string,
  tagCode: string,
  cursor?: string,
  limit = 20,
): Promise<{ rows: ScanRow[]; nextCursor: string | null }> {
  if (!enabled()) return { rows: [], nextCursor: null };

  const tag = await getTag(ownerId, tagCode);
  if (!tag) return { rows: [], nextCursor: null };

  let query = adminClient()
    .from('scan_events')
    .select('id, created_at, device, city, country')
    .eq('tag_id', tag.id)
    .order('created_at', { ascending: false })
    .limit(limit + 1);

  if (cursor) query = query.lt('created_at', cursor);

  const { data } = await query.overrideTypes<
    {
      id: string;
      created_at: string;
      device: string | null;
      city: string | null;
      country: string | null;
    }[]
  >();

  const all = data ?? [];
  const rows = all.slice(0, limit).map((r) => ({
    id: r.id,
    createdAt: r.created_at,
    device: r.device,
    city: r.city,
    country: r.country,
  }));

  return {
    rows,
    nextCursor: all.length > limit ? (rows.at(-1)?.createdAt ?? null) : null,
  };
}
