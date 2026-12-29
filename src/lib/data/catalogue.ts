import 'server-only';
import { cache } from 'react';
import { publicClient } from '@/lib/supabase/server';
import { hasSupabase } from '@/lib/env';
import type {
  ContactReasonRow,
  FaqRow,
  I18nText,
  ProductRow,
  ProductVariantRow,
  ShippingZoneRow,
  TagTypeRow,
  VariantContentRow,
} from '@/lib/supabase/types';
import {
  SEED_CONTACT_REASONS,
  SEED_FAQS,
  SEED_PRODUCTS,
  SEED_SHIPPING_ZONES,
  SEED_TAG_TYPES,
  SEED_TYPE_REASONS,
} from './seed';

/**
 * Every read the public site makes. Each one tries the database and falls
 * back to the seed rows, so a missing key or a cold database degrades the
 * content, never the page.
 *
 * `cache` dedupes within a single render pass; `revalidate` on the page
 * controls how long the rendered HTML is reused.
 */

export type ProductWithVariants = ProductRow & {
  variants: (ProductVariantRow & { contents: VariantContentRow[] })[];
};

/** Logs once and returns the fallback, rather than throwing into a page. */
function fallback<T>(what: string, value: T, error?: unknown): T {
  if (process.env.NODE_ENV === 'development') {
    console.warn(`[catalogue] using seed data for ${what}`, error instanceof Error ? error.message : '');
  }
  return value;
}

export const getProducts = cache(async (): Promise<ProductWithVariants[]> => {
  if (!hasSupabase()) return fallback('products', SEED_PRODUCTS);
  try {
    const sb = publicClient();
    const { data, error } = await sb
      .from('products')
      .select(
        'id, slug, kind, category, name, summary, description, badge, seo, is_active, sort_order, created_at, updated_at,' +
          'variants:product_variants(id, product_id, sku, name, price_halalas, compare_at_halalas, stock_qty, low_stock_at, is_active, sort_order, created_at, updated_at,' +
          'contents:variant_contents(variant_id, tag_type, form, qty))',
      )
      .eq('is_active', true)
      .order('sort_order');
    if (error) throw error;
    if (!data?.length) return fallback('products (empty)', SEED_PRODUCTS);
    return (data as unknown as ProductWithVariants[]).map((p) => ({
      ...p,
      variants: (p.variants ?? [])
        .filter((v) => v.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
    }));
  } catch (e) {
    return fallback('products', SEED_PRODUCTS, e);
  }
});

export const getProductBySlug = cache(
  async (slug: string): Promise<ProductWithVariants | null> => {
    const all = await getProducts();
    return all.find((p) => p.slug === slug) ?? null;
  },
);

export const getTagTypes = cache(async (): Promise<TagTypeRow[]> => {
  if (!hasSupabase()) return SEED_TAG_TYPES;
  try {
    const { data, error } = await publicClient()
      .from('tag_types')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    if (error) throw error;
    return data?.length ? (data as TagTypeRow[]) : SEED_TAG_TYPES;
  } catch (e) {
    return fallback('tag_types', SEED_TAG_TYPES, e);
  }
});

export const getContactReasons = cache(async (): Promise<ContactReasonRow[]> => {
  if (!hasSupabase()) return SEED_CONTACT_REASONS;
  try {
    const { data, error } = await publicClient()
      .from('contact_reasons')
      .select('*')
      .eq('is_active', true)
      .eq('is_emergency', false);
    if (error) throw error;
    return data?.length ? (data as ContactReasonRow[]) : SEED_CONTACT_REASONS;
  } catch (e) {
    return fallback('contact_reasons', SEED_CONTACT_REASONS, e);
  }
});

/** The reasons shown for one tag type, in the order staff set. */
export const getReasonsForType = cache(
  async (tagType: string): Promise<ContactReasonRow[]> => {
    const all = await getContactReasons();
    const byKey = new Map(all.map((r) => [r.key, r]));

    if (!hasSupabase()) {
      return (SEED_TYPE_REASONS[tagType] ?? SEED_TYPE_REASONS.car)
        .map((k) => byKey.get(k))
        .filter((r): r is ContactReasonRow => Boolean(r));
    }
    try {
      const { data, error } = await publicClient()
        .from('tag_type_reasons')
        .select('reason, sort_order')
        .eq('tag_type', tagType)
        .order('sort_order')
        .overrideTypes<{ reason: string; sort_order: number }[]>();
      if (error) throw error;
      const picked = (data ?? [])
        .map((r) => byKey.get(r.reason))
        .filter((r): r is ContactReasonRow => Boolean(r));
      if (picked.length) return picked;
    } catch (e) {
      fallback('tag_type_reasons', null, e);
    }
    return (SEED_TYPE_REASONS[tagType] ?? SEED_TYPE_REASONS.car)
      .map((k) => byKey.get(k))
      .filter((r): r is ContactReasonRow => Boolean(r));
  },
);

export const getFaqs = cache(async (category?: string): Promise<FaqRow[]> => {
  if (!hasSupabase()) {
    return category ? SEED_FAQS.filter((f) => f.category === category) : SEED_FAQS;
  }
  try {
    let q = publicClient().from('faqs').select('*').eq('is_active', true).order('sort_order');
    if (category) q = q.eq('category', category);
    const { data, error } = await q;
    if (error) throw error;
    return data?.length ? (data as FaqRow[]) : SEED_FAQS;
  } catch (e) {
    return fallback('faqs', SEED_FAQS, e);
  }
});

export const getShippingZones = cache(async (): Promise<ShippingZoneRow[]> => {
  if (!hasSupabase()) return SEED_SHIPPING_ZONES;
  try {
    const { data, error } = await publicClient()
      .from('shipping_zones')
      .select('*')
      .eq('is_active', true);
    if (error) throw error;
    return data?.length ? (data as ShippingZoneRow[]) : SEED_SHIPPING_ZONES;
  } catch (e) {
    return fallback('shipping_zones', SEED_SHIPPING_ZONES, e);
  }
});

/** The zone that serves a city, or the catch-all zone. */
export async function zoneForCity(city: string): Promise<ShippingZoneRow | null> {
  const zones = await getShippingZones();
  const key = city.trim().toLowerCase();
  return zones.find((z) => z.cities.includes(key)) ?? zones.find((z) => z.cities.length === 0) ?? null;
}

/** The review fields the public is allowed to read. */
export type PublicReview = {
  id: string;
  product_id: string;
  display_name: string;
  rating: number;
  body: string | null;
  locale: 'ar' | 'en';
  status: string;
  is_featured: boolean;
  created_at: string;
};

/** Approved reviews. Returns [] when there are none, so the section hides. */
export const getReviews = cache(async (productId?: string): Promise<PublicReview[]> => {
  if (!hasSupabase()) return [];
  try {
    let q = publicClient()
      .from('reviews')
      .select('id, product_id, display_name, rating, body, locale, status, is_featured, created_at')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(12);
    if (productId) q = q.eq('product_id', productId);
    const { data, error } = await q.overrideTypes<PublicReview[]>();
    if (error) throw error;
    return data ?? [];
  } catch {
    return [];
  }
});

/** Public site settings, as a plain object keyed by setting name. */
export const getSettings = cache(async (): Promise<Record<string, unknown>> => {
  const defaults: Record<string, unknown> = {
    brand: { name: 'SAYYARAQR Code', cr_number: null, vat_number: null },
    vat_percent: 15,
    default_locale: 'ar',
    support: { phone: null, whatsapp: null, email: null, hours: null },
    social: { x: null, instagram: null, tiktok: null, snapchat: null },
    payment_methods: { cod: true, mada: false, card: false, apple_pay: false, stc_pay: false },
    features: { calls: false, medical: false, sale_listings: true },
  };
  if (!hasSupabase()) return defaults;
  try {
    const { data, error } = await publicClient()
      .from('site_settings')
      .select('key, value')
      .eq('is_public', true)
      .overrideTypes<{ key: string; value: unknown }[]>();
    if (error) throw error;
    const out = { ...defaults };
    for (const row of data ?? []) out[row.key] = row.value;
    return out;
  } catch (e) {
    return fallback('site_settings', defaults, e);
  }
});

/** Section order and visibility for a page, from page_sections. */
export const getPageSections = cache(async (page = 'home') => {
  /*
   * Products sit high on purpose: someone who already wants a tag should
   * not have to scroll past four explainer sections to buy one. The real
   * order comes from page_sections, which staff can change; this is only
   * the fallback when the database is unreachable.
   */
  const DEFAULT_HOME = [
    'hero', 'trust_bar', 'products', 'how_it_works', 'live_demo', 'packs',
    'situations', 'privacy', 'dashboard_preview', 'reviews', 'bulk', 'faq', 'final_cta',
  ];
  if (!hasSupabase()) return DEFAULT_HOME;
  try {
    const { data, error } = await publicClient()
      .from('page_sections')
      .select('key, sort_order, is_visible')
      .eq('page', page)
      .eq('is_visible', true)
      .order('sort_order')
      .overrideTypes<{ key: string; sort_order: number; is_visible: boolean }[]>();
    if (error) throw error;
    return data?.length ? data.map((r) => r.key) : DEFAULT_HOME;
  } catch (e) {
    return fallback('page_sections', DEFAULT_HOME, e);
  }
});

/** Pick the active language out of a translated database value. */
export function t(text: Partial<I18nText> | null | undefined, locale: 'ar' | 'en'): string {
  if (!text) return '';
  return text[locale] ?? text.en ?? text.ar ?? '';
}

/** The lowest price across a product's variants, for a "from" label. */
export function lowestPrice(p: ProductWithVariants): number {
  return Math.min(...p.variants.map((v) => v.price_halalas));
}

/** Total tags a variant contains, for the "what's in the pack" line. */
export function tagCount(contents: VariantContentRow[]): number {
  return contents.reduce((sum, c) => sum + c.qty, 0);
}
