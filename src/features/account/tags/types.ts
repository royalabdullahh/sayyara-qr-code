import 'server-only';
import { publicClient } from '@/lib/supabase/server';
import { hasSupabase } from '@/lib/env';
import type { I18nText } from '@/lib/supabase/types';

/**
 * Tag types, which decide what an owner is asked for and what a stranger
 * is shown. Staff edit them in the admin; nothing here is hard-coded.
 */

export type TagType = {
  key: string;
  name: I18nText;
  scanTitle: I18nText;
  icon: string;
  /** What the owner fills in: nickname, make, model, colour, plate, details. */
  fields: string[];
  publicFields: string[];
  isVehicle: boolean;
};

/** Used only when Supabase is unreachable, so the screen can still be seen. */
const FALLBACK: TagType[] = [
  {
    key: 'car',
    name: { ar: 'سيارة', en: 'Car' },
    scanTitle: { ar: 'تواصل مع مالك السيارة', en: 'Contact the car owner' },
    icon: 'car',
    fields: ['nickname', 'make', 'model', 'colour', 'plate'],
    publicFields: ['make', 'model', 'colour', 'plate'],
    isVehicle: true,
  },
];

export async function getTagTypes(): Promise<TagType[]> {
  if (!hasSupabase()) return FALLBACK;
  try {
    const { data } = await publicClient()
      .from('tag_types')
      .select('key, name, scan_title, icon, fields, public_fields, is_vehicle')
      .eq('is_active', true)
      .order('sort_order')
      .overrideTypes<
        {
          key: string;
          name: I18nText;
          scan_title: I18nText;
          icon: string;
          fields: string[] | null;
          public_fields: string[] | null;
          is_vehicle: boolean;
        }[]
      >();

    if (!data?.length) return FALLBACK;

    return data.map((r) => ({
      key: r.key,
      name: r.name as I18nText,
      scanTitle: r.scan_title as I18nText,
      icon: r.icon,
      fields: r.fields ?? [],
      publicFields: r.public_fields ?? [],
      isVehicle: r.is_vehicle,
    }));
  } catch {
    return FALLBACK;
  }
}

export async function getTagType(key: string): Promise<TagType | null> {
  return (await getTagTypes()).find((t) => t.key === key) ?? null;
}
