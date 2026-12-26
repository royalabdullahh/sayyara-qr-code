/**
 * Database types, written from supabase/migrations/0001_init.sql.
 *
 * When the Supabase CLI is logged in, regenerate instead of editing:
 *   pnpm db:types
 */

export type Json = string | number | boolean | null | { [k: string]: Json } | Json[];

/** Translated text. Every user-facing string in the database is this shape. */
export type I18nText = { ar: string; en: string };

export type AppLocale = 'ar' | 'en';
export type StaffRole = 'super_admin' | 'operations' | 'support' | 'content' | 'finance';
export type TagStatus = 'generated' | 'printed' | 'sold' | 'active' | 'paused' | 'lost' | 'retired';
export type BatchStatus = 'queued' | 'generating' | 'ready' | 'sent_to_printer' | 'received' | 'failed';
export type OrderStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned'
  | 'refunded';
export type PaymentStatus =
  | 'pending'
  | 'authorized'
  | 'paid'
  | 'failed'
  | 'refunded'
  | 'partially_refunded'
  | 'voided';
export type PaymentMethod = 'mada' | 'card' | 'apple_pay' | 'stc_pay' | 'tabby' | 'tamara' | 'cod';
export type ShipmentStatus =
  | 'pending'
  | 'label_created'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'failed'
  | 'returned';
export type DiscountType = 'percent' | 'fixed' | 'free_shipping';
export type ProductKind = 'single' | 'bundle';
export type SessionStatus = 'open' | 'delivered' | 'acknowledged' | 'resolved' | 'expired' | 'blocked';
export type MessageSender = 'scanner' | 'owner' | 'system';
export type NotifyChannel = 'whatsapp' | 'sms' | 'email' | 'voice' | 'in_app';
export type NotifyStatus = 'queued' | 'sending' | 'sent' | 'delivered' | 'read' | 'failed' | 'skipped';
export type ReviewStatus = 'pending' | 'approved' | 'rejected';
export type PublishStatus = 'draft' | 'scheduled' | 'published' | 'archived';
export type RequestStatus = 'new' | 'in_progress' | 'done' | 'rejected';
export type TransferStatus = 'pending' | 'accepted' | 'cancelled' | 'expired';

/** Shop categories, as used by products.category. */
export type ProductCategory = 'car' | 'bike' | 'home' | 'items' | 'pets' | 'packs';

export interface TagTypeRow {
  key: string;
  name: I18nText;
  scan_title: I18nText;
  icon: string;
  fields: string[];
  public_fields: string[];
  is_vehicle: boolean;
  sort_order: number;
  is_active: boolean;
}

export interface ContactReasonRow {
  key: string;
  label: I18nText;
  message: I18nText;
  icon: string;
  is_emergency: boolean;
  is_urgent: boolean;
  is_active: boolean;
}

export interface ProductRow {
  id: string;
  slug: string;
  kind: ProductKind;
  category: string;
  name: I18nText;
  summary: Partial<I18nText>;
  description: Partial<I18nText>;
  badge: I18nText | null;
  seo: Json;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductVariantRow {
  id: string;
  product_id: string;
  sku: string;
  name: I18nText;
  price_halalas: number;
  compare_at_halalas: number | null;
  stock_qty: number;
  low_stock_at: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface VariantContentRow {
  variant_id: string;
  tag_type: string;
  form: string;
  qty: number;
}

export interface ProductImageRow {
  id: string;
  product_id: string;
  storage_path: string;
  alt: Partial<I18nText>;
  width: number;
  height: number;
  blurhash: string | null;
  sort_order: number;
}

export interface ShippingZoneRow {
  id: string;
  name: I18nText;
  cities: string[];
  fee_halalas: number;
  free_over_halalas: number | null;
  cod_enabled: boolean;
  cod_fee_halalas: number;
  eta_days_min: number;
  eta_days_max: number;
  is_active: boolean;
  created_at: string;
}

export interface PageSectionRow {
  id: string;
  page: string;
  key: string;
  content: Json;
  sort_order: number;
  is_visible: boolean;
  updated_at: string;
}

export interface FaqRow {
  id: string;
  category: string;
  question: I18nText;
  answer: I18nText;
  sort_order: number;
  is_active: boolean;
}

export interface ReviewRow {
  id: string;
  product_id: string;
  display_name: string;
  rating: number;
  body: string | null;
  locale: AppLocale;
  status: ReviewStatus;
  is_featured: boolean;
  created_at: string;
}

export interface BlogPostRow {
  id: string;
  locale: AppLocale;
  slug: string;
  group_id: string;
  title: string;
  excerpt: string | null;
  body_md: string;
  cover_path: string | null;
  cover_alt: string | null;
  seo: Json;
  status: PublishStatus;
  published_at: string | null;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteSettingRow {
  key: string;
  value: Json;
  is_public: boolean;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  order_no: string;
  user_id: string | null;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  contact_name: string;
  contact_phone: string;
  contact_email: string | null;
  shipping_address: Json;
  locale: AppLocale;
  currency: string;
  subtotal_halalas: number;
  discount_halalas: number;
  shipping_halalas: number;
  cod_fee_halalas: number;
  total_halalas: number;
  vat_halalas: number;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  variant_id: string | null;
  sku: string;
  name: I18nText;
  contents: Json;
  tags_count: number;
  qty: number;
  unit_price_halalas: number;
  line_total_halalas: number;
}

export interface OutboxEventRow {
  id: number;
  topic: string;
  payload: Json;
  priority: number;
  attempts: number;
  locked_until: string | null;
  processed_at: string | null;
  created_at: string;
}

/** Shape returned by the place_order database function. */
export type PlaceOrderResult =
  | { ok: true; order_id: string; order_no: string; total: number; replayed: boolean }
  | { ok: false; error: string; sku?: string; left?: number };

/** Shape returned by get_public_tag. */
export type PublicTag =
  | { state: 'not_activated'; type: string }
  | { state: 'retired' }
  | { state: 'paused'; type: string }
  | {
      state: 'active' | 'lost';
      type: string;
      type_name: I18nText;
      title: I18nText;
      icon: string;
      details: Record<string, string>;
      reasons: { key: string; label: I18nText; icon: string }[];
      allow_message: boolean;
      allow_call: boolean;
      allow_photo: boolean;
      show_emergency: boolean;
      has_medical: boolean;
      status_message: string | null;
    };

/**
 * Minimal Database generic for the Supabase client. Tables are listed with
 * the row shapes the website reads; writes go through the SQL functions.
 */
export interface Database {
  public: {
    Tables: {
      tag_types: { Row: TagTypeRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      contact_reasons: { Row: ContactReasonRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      tag_type_reasons: {
        Row: { tag_type: string; reason: string; sort_order: number };
        Insert: never;
        Update: Record<string, never>;
        Relationships: [];
      };
      products: { Row: ProductRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      product_variants: { Row: ProductVariantRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      variant_contents: { Row: VariantContentRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      product_images: { Row: ProductImageRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      shipping_zones: { Row: ShippingZoneRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      page_sections: { Row: PageSectionRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      faqs: { Row: FaqRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      reviews: { Row: ReviewRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      blog_posts: { Row: BlogPostRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      site_settings: { Row: SiteSettingRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      orders: { Row: OrderRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      order_items: { Row: OrderItemRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      outbox_events: { Row: OutboxEventRow; Insert: Record<string, never>; Update: Record<string, never>; Relationships: [] };
      carts: {
        Row: {
          id: string;
          user_id: string | null;
          token_hash: string | null;
          discount_code: string | null;
          locale: AppLocale;
          expires_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          token_hash?: string | null;
          discount_code?: string | null;
          locale?: AppLocale;
        };
        Update: { discount_code?: string | null; locale?: AppLocale };
        Relationships: [];
      };
      cart_items: {
        Row: { cart_id: string; variant_id: string; qty: number };
        Insert: { cart_id: string; variant_id: string; qty: number };
        Update: { qty?: number };
        Relationships: [];
      };
      support_tickets: {
        Row: {
          id: string;
          name: string;
          phone_e164: string | null;
          email: string | null;
          topic: string;
          message: string;
          status: RequestStatus;
          created_at: string;
        };
        Insert: {
          name: string;
          phone_e164?: string | null;
          email?: string | null;
          topic: string;
          message: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      bulk_inquiries: {
        Row: {
          id: string;
          kind: string;
          company: string;
          contact_name: string;
          phone_e164: string;
          email: string | null;
          tag_type: string | null;
          quantity: number | null;
          message: string | null;
          status: RequestStatus;
          created_at: string;
        };
        Insert: {
          kind?: string;
          company: string;
          contact_name: string;
          phone_e164: string;
          email?: string | null;
          tag_type?: string | null;
          quantity?: number | null;
          message?: string | null;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      place_order: { Args: Record<string, unknown>; Returns: Json };
      get_public_tag: { Args: { p_code: string }; Returns: Json };
      record_scan: { Args: Record<string, unknown>; Returns: undefined };
      open_contact_session: { Args: Record<string, unknown>; Returns: Json };
      claim_outbox: { Args: { p_limit?: number }; Returns: OutboxEventRow[] };
    };
    Enums: {
      app_locale: AppLocale;
      order_status: OrderStatus;
      payment_method: PaymentMethod;
      tag_status: TagStatus;
    };
  };
}
