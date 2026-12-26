-- =====================================================================
-- SAYARA Code: COMPLETE DATABASE. Run this one file, once.
--
-- Supabase dashboard > SQL Editor > New query > paste everything > Run.
-- It creates: all tables, indexes, functions, security rules, storage
-- buckets and starter data (tag types, scan reasons, products, delivery).
-- If a run fails half way, run the same file again: it cleans up first.
--
-- Rules this file follows
--   1. Money is an integer in halalas (SAR 49.00 = 4900). Never floats.
--   2. Translated text is jsonb: {"ar": "...", "en": "..."}.
--   3. RLS is ON for every table. No policy = nobody but the server.
--   4. Business writes go through functions callable only by the server.
--   5. Scanner phones and medical data are stored encrypted by the app.
--   6. Tag types and scan reasons are ROWS, not code: staff can add
--      "boat" or "wheelchair" in the admin without a developer.
-- =====================================================================
begin;

-- Safe to run again: an unfinished or unused SAYARA database is rebuilt.
-- If it already holds people, orders or tags, or the tables belong to
-- another app, this stops and changes nothing.
do $$
declare r record; t text; used boolean := false;
begin
  if to_regclass('public.order_no_seq') is null then
    if to_regclass('public.products') is not null or to_regclass('public.orders') is not null or to_regclass('public.profiles') is not null then
      raise exception 'This project already has tables from another app. Use a new, empty Supabase project (nothing was changed).';
    end if;
  else
    foreach t in array array['profiles','orders','tags','tag_batches'] loop
      if to_regclass('public.' || t) is not null and not used then
        execute format('select exists (select 1 from public.%I)', t) into used;
      end if;
    end loop;
    if used then
      raise exception 'SAYARA is already set up here and has data. Nothing was changed, you do not need to run this file again.';
    end if;
    execute 'drop trigger if exists on_auth_user_created on auth.users';
    foreach t in array array['profiles','staff_members','addresses','consents','data_requests','tag_types','contact_reasons','tag_type_reasons','products','product_variants','variant_contents','product_images','discount_codes','shipping_zones','carts','cart_items','orders','order_items','order_events','discount_redemptions','payments','refunds','shipments','invoices','bulk_inquiries','tag_batches','assets','tags','tag_settings','emergency_contacts','medical_profiles','tag_transfers','reminders','sale_listings','scan_events','contact_sessions','contact_messages','call_sessions','emergency_alerts','blocked_visitors','abuse_reports','message_templates','notifications','outbox_events','webhook_events','reviews','blog_posts','faqs','page_sections','support_tickets','site_settings','audit_logs','daily_stats'] loop
      execute format('drop table if exists public.%I cascade', t);
    end loop;
    for r in select p.oid::regprocedure as f from pg_proc p where p.pronamespace = 'public'::regnamespace
              and p.proname in ('accept_tag_transfer','activate_tag','admin_list_orders','admin_list_tags','cancel_order','claim_outbox','gen_tag_code','get_public_tag','handle_new_user','is_staff','mark_order_paid','open_contact_session','pack_order','place_order','record_scan','refresh_daily_stats','set_order_status','set_updated_at') loop
      execute 'drop function if exists ' || r.f || ' cascade';
    end loop;
    foreach t in array array['app_locale','staff_role','tag_status','batch_status','order_status','payment_status','payment_method','shipment_status','discount_type','product_kind','session_status','message_sender','notify_channel','notify_status','review_status','publish_status','request_status','transfer_status','tag_type','contact_reason'] loop
      execute format('drop type if exists public.%I cascade', t);
    end loop;
    drop sequence if exists public.order_no_seq, public.batch_no_seq;
  end if;
end $$;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm  with schema extensions;

-- Nothing is reachable by the browser roles unless granted below.
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 1. ENUMS
-- ---------------------------------------------------------------------
create type public.app_locale        as enum ('ar','en');
create type public.staff_role        as enum ('super_admin','operations','support','content','finance');
create type public.tag_status        as enum ('generated','printed','sold','active','paused','lost','retired');
create type public.batch_status      as enum ('queued','generating','ready','sent_to_printer','received','failed');
create type public.order_status      as enum ('pending_payment','confirmed','processing','shipped','delivered','cancelled','returned','refunded');
create type public.payment_status    as enum ('pending','authorized','paid','failed','refunded','partially_refunded','voided');
create type public.payment_method    as enum ('mada','card','apple_pay','stc_pay','tabby','tamara','cod');
create type public.shipment_status   as enum ('pending','label_created','picked_up','in_transit','out_for_delivery','delivered','failed','returned');
create type public.discount_type     as enum ('percent','fixed','free_shipping');
create type public.product_kind      as enum ('single','bundle');
create type public.session_status    as enum ('open','delivered','acknowledged','resolved','expired','blocked');
create type public.message_sender    as enum ('scanner','owner','system');
create type public.notify_channel    as enum ('whatsapp','sms','email','voice','in_app');
create type public.notify_status     as enum ('queued','sending','sent','delivered','read','failed','skipped');
create type public.review_status     as enum ('pending','approved','rejected');
create type public.publish_status    as enum ('draft','scheduled','published','archived');
create type public.request_status    as enum ('new','in_progress','done','rejected');
create type public.transfer_status   as enum ('pending','accepted','cancelled','expired');

-- ---------------------------------------------------------------------
-- 2. SMALL HELPERS
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Crockford base32 without I, L, O, U: easy to read from a sticker.
-- 10 characters = 50 random bits, so tag URLs cannot be guessed.
create or replace function public.gen_tag_code(p_len int default 10) returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  b bytea := extensions.gen_random_bytes(p_len);
  out text := '';
begin
  for i in 0..p_len - 1 loop
    out := out || substr(alphabet, (get_byte(b, i) % 32) + 1, 1);
  end loop;
  return out;
end $$;

create sequence public.order_no_seq start 10001;
create sequence public.batch_no_seq start 101;

-- ---------------------------------------------------------------------
-- 3. PEOPLE
-- ---------------------------------------------------------------------
create table public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  full_name        text check (char_length(full_name) <= 120),
  phone_e164       text unique check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  email            text check (char_length(email) <= 254),
  locale           public.app_locale not null default 'ar',
  whatsapp_enabled boolean not null default true,
  marketing_opt_in boolean not null default false,
  is_blocked       boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index profiles_created_idx    on public.profiles (created_at desc, id desc);
create index profiles_name_trgm_idx  on public.profiles using gin (full_name extensions.gin_trgm_ops);
create index profiles_phone_trgm_idx on public.profiles using gin (phone_e164 extensions.gin_trgm_ops);

create table public.staff_members (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  role       public.staff_role not null,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

-- Super admins pass every check.
create or replace function public.is_staff(variadic p_roles public.staff_role[] default '{}')
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff_members s
    where s.user_id = (select auth.uid())
      and s.is_active
      and (s.role = 'super_admin' or cardinality(p_roles) = 0 or s.role = any (p_roles))
  );
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, phone_e164, email)
  values (
    new.id,
    case when nullif(new.phone,'') is null then null
         when left(new.phone,1) = '+' then new.phone
         else '+' || new.phone end,
    new.email
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.addresses (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  recipient        text not null check (char_length(recipient) <= 120),
  phone_e164       text not null check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  city             text not null,
  district         text not null,
  street           text not null,
  building_no      text,
  postal_code      text check (postal_code ~ '^[0-9]{5}$'),
  national_address text check (national_address ~ '^[A-Z]{4}[0-9]{4}$'),
  notes            text check (char_length(notes) <= 300),
  is_default       boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
create unique index addresses_one_default_idx on public.addresses (user_id) where is_default;

-- PDPL: what was agreed to, which version, and when it was withdrawn.
create table public.consents (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles(id) on delete cascade,
  kind           text not null check (kind in ('privacy_policy','terms','marketing','medical_data','emergency_contacts','cross_border_transfer')),
  policy_version text not null,
  locale         public.app_locale not null,
  granted_at     timestamptz not null default now(),
  withdrawn_at   timestamptz
);
create index consents_user_kind_idx on public.consents (user_id, kind, granted_at desc);

-- PDPL: access, correction and deletion requests.
create table public.data_requests (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references public.profiles(id) on delete set null,
  kind         text not null check (kind in ('export','correct','delete')),
  status       public.request_status not null default 'new',
  details      text check (char_length(details) <= 2000),
  export_path  text,
  due_at       timestamptz not null default now() + interval '30 days',
  completed_at timestamptz,
  created_at   timestamptz not null default now()
);
create index data_requests_user_idx on public.data_requests (user_id);
create index data_requests_open_idx on public.data_requests (due_at) where status in ('new','in_progress');

-- ---------------------------------------------------------------------
-- 4. TAG TYPES, SCAN REASONS, CATALOGUE
-- ---------------------------------------------------------------------
-- What a tag can be stuck on. "fields" lists what the owner fills in and
-- "public_fields" lists what a stranger may see after scanning.
create table public.tag_types (
  key           text primary key check (key ~ '^[a-z][a-z0-9_]{1,30}$'),
  name          jsonb not null check (name ? 'ar' and name ? 'en'),
  scan_title    jsonb not null check (scan_title ? 'ar' and scan_title ? 'en'),
  icon          text not null default 'tag',
  fields        text[] not null default '{}',
  public_fields text[] not null default '{}',
  is_vehicle    boolean not null default false,
  sort_order    int not null default 0,
  is_active     boolean not null default true
);

-- The buttons on the scan page.
create table public.contact_reasons (
  key          text primary key check (key ~ '^[a-z][a-z0-9_]{1,30}$'),
  label        jsonb not null check (label ? 'ar' and label ? 'en'),   -- button text
  message      jsonb not null check (message ? 'ar' and message ? 'en'), -- what the owner receives
  icon         text not null default 'message',
  is_emergency boolean not null default false,
  is_urgent    boolean not null default false, -- ignores quiet hours
  is_active    boolean not null default true
);

create table public.tag_type_reasons (
  tag_type   text not null references public.tag_types(key) on delete cascade,
  reason     text not null references public.contact_reasons(key) on delete cascade,
  sort_order int not null default 0,
  primary key (tag_type, reason)
);
create index tag_type_reasons_reason_idx on public.tag_type_reasons (reason);

create table public.products (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind        public.product_kind not null default 'single',
  category    text not null default 'car', -- shop filter: car, bike, home, items, pets, packs
  name        jsonb not null check (name ? 'ar' and name ? 'en'),
  summary     jsonb not null default '{}',
  description jsonb not null default '{}',
  badge       jsonb,
  seo         jsonb not null default '{}',
  is_active   boolean not null default false,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index products_category_idx on public.products (category, sort_order) where is_active;
create index products_active_idx on public.products (sort_order, id) where is_active;

create table public.product_variants (
  id                 uuid primary key default gen_random_uuid(),
  product_id         uuid not null references public.products(id) on delete cascade,
  sku                text not null unique,
  name               jsonb not null check (name ? 'ar' and name ? 'en'),
  price_halalas      int not null check (price_halalas >= 0),
  compare_at_halalas int check (compare_at_halalas > price_halalas),
  stock_qty          int not null default 0 check (stock_qty >= 0),
  low_stock_at       int not null default 20,
  is_active          boolean not null default true,
  sort_order         int not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index product_variants_product_idx on public.product_variants (product_id, sort_order);

-- What is inside the pack: 1 row for a single tag, several for a bundle.
create table public.variant_contents (
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  tag_type   text not null references public.tag_types(key) on update cascade,
  form       text not null default 'sticker', -- windscreen, sticker, keyring, luggage, door, pet
  qty        int not null check (qty between 1 and 1000),
  primary key (variant_id, tag_type, form)
);
create index variant_contents_type_idx on public.variant_contents (tag_type);

create table public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  alt          jsonb not null default '{}',
  width        int not null,
  height       int not null,
  blurhash     text,
  sort_order   int not null default 0
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

create table public.discount_codes (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique check (code = upper(code) and char_length(code) between 3 and 30),
  type              public.discount_type not null,
  value             int not null default 0 check (value >= 0), -- percent: 1..100, fixed: halalas
  min_order_halalas int not null default 0,
  max_uses          int,
  max_uses_per_phone int not null default 1,
  used_count        int not null default 0,
  starts_at         timestamptz not null default now(),
  ends_at           timestamptz,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  check (type <> 'percent' or value between 1 and 100)
);

create table public.shipping_zones (
  id                uuid primary key default gen_random_uuid(),
  name              jsonb not null,
  cities            text[] not null default '{}', -- empty = default zone
  fee_halalas       int not null check (fee_halalas >= 0),
  free_over_halalas int,
  cod_enabled       boolean not null default true,
  cod_fee_halalas   int not null default 0,
  eta_days_min      int not null default 1,
  eta_days_max      int not null default 4,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now()
);
create index shipping_zones_cities_idx on public.shipping_zones using gin (cities);

-- ---------------------------------------------------------------------
-- 5. CART, ORDERS, PAYMENTS, DELIVERY
-- ---------------------------------------------------------------------
create table public.carts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references public.profiles(id) on delete cascade,
  token_hash    text unique,               -- guest cart: sha256 of the cookie token
  discount_code text,
  locale        public.app_locale not null default 'ar',
  expires_at    timestamptz not null default now() + interval '30 days',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (user_id is not null or token_hash is not null)
);
create unique index carts_user_idx on public.carts (user_id) where user_id is not null;
create index carts_expiry_idx on public.carts (expires_at);

create table public.cart_items (
  cart_id    uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  qty        int not null check (qty between 1 and 50),
  primary key (cart_id, variant_id)
);
create index cart_items_variant_idx on public.cart_items (variant_id);

create table public.orders (
  id               uuid primary key default gen_random_uuid(),
  order_no         text not null unique default ('SC-' || nextval('public.order_no_seq')),
  user_id          uuid references public.profiles(id) on delete set null,
  idempotency_key  text not null unique,
  status           public.order_status not null,
  payment_status   public.payment_status not null default 'pending',
  payment_method   public.payment_method not null,
  contact_name     text not null,
  contact_phone    text not null,
  contact_email    text,
  shipping_address jsonb not null,
  locale           public.app_locale not null default 'ar',
  currency         char(3) not null default 'SAR',
  subtotal_halalas int not null check (subtotal_halalas >= 0),
  discount_halalas int not null default 0 check (discount_halalas >= 0),
  shipping_halalas int not null default 0 check (shipping_halalas >= 0),
  cod_fee_halalas  int not null default 0 check (cod_fee_halalas >= 0),
  total_halalas    int not null check (total_halalas >= 0),
  vat_halalas      int not null default 0,  -- already inside total (prices include VAT)
  discount_code_id uuid references public.discount_codes(id) on delete set null,
  utm              jsonb not null default '{}',
  staff_note       text,
  expires_at       timestamptz,            -- unpaid online orders release stock after this
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index orders_created_idx        on public.orders (created_at desc, id desc);
create index orders_status_created_idx on public.orders (status, created_at desc, id desc);
create index orders_user_idx           on public.orders (user_id, created_at desc);
create index orders_unpaid_idx         on public.orders (expires_at) where status = 'pending_payment';
create index orders_discount_idx       on public.orders (discount_code_id) where discount_code_id is not null;
create index orders_name_trgm_idx      on public.orders using gin (contact_name extensions.gin_trgm_ops);
create index orders_phone_trgm_idx     on public.orders using gin (contact_phone extensions.gin_trgm_ops);
create index orders_no_trgm_idx        on public.orders using gin (order_no extensions.gin_trgm_ops);

create table public.order_items (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references public.orders(id) on delete cascade,
  variant_id         uuid references public.product_variants(id) on delete set null,
  sku                text not null,
  name               jsonb not null,           -- snapshot: later edits do not change old orders
  contents           jsonb not null,           -- [{"tag_type":"car","form":"windscreen","qty":1}] per unit
  tags_count         int not null,             -- tags to pack for this line
  qty                int not null check (qty > 0),
  unit_price_halalas int not null,
  line_total_halalas int not null
);
create index order_items_order_idx   on public.order_items (order_id);
create index order_items_variant_idx on public.order_items (variant_id);

create table public.order_events (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders(id) on delete cascade,
  event      text not null,
  data       jsonb not null default '{}',
  actor_id   uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, id);

create table public.discount_redemptions (
  id         uuid primary key default gen_random_uuid(),
  code_id    uuid not null references public.discount_codes(id) on delete cascade,
  order_id   uuid not null unique references public.orders(id) on delete cascade,
  phone_e164 text not null,
  created_at timestamptz not null default now()
);
create index discount_redemptions_code_phone_idx on public.discount_redemptions (code_id, phone_e164);

create table public.payments (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null references public.orders(id) on delete restrict,
  provider            text not null default 'unassigned', -- cod, mock, or the gateway chosen later
  provider_payment_id text,
  method              public.payment_method not null,
  status              public.payment_status not null default 'pending',
  amount_halalas      int not null check (amount_halalas >= 0),
  refunded_halalas    int not null default 0,
  failure_code        text,
  raw                 jsonb not null default '{}', -- never card data
  paid_at             timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (refunded_halalas <= amount_halalas)
);
create unique index payments_provider_ref_idx on public.payments (provider, provider_payment_id) where provider_payment_id is not null;
create index payments_status_idx on public.payments (status, created_at desc, id desc);
create index payments_order_idx on public.payments (order_id);

create table public.refunds (
  id                 uuid primary key default gen_random_uuid(),
  payment_id         uuid not null references public.payments(id) on delete restrict,
  provider_refund_id text,
  amount_halalas     int not null check (amount_halalas > 0),
  reason             text not null,
  status             public.request_status not null default 'new',
  created_by         uuid references public.profiles(id) on delete set null,
  created_at         timestamptz not null default now()
);
create index refunds_payment_idx on public.refunds (payment_id);

create table public.shipments (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders(id) on delete restrict,
  provider        text not null default 'manual',
  courier         text,
  tracking_no     text,
  tracking_url    text,
  label_path      text,
  status          public.shipment_status not null default 'pending',
  shipped_at      timestamptz,
  delivered_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index shipments_order_idx on public.shipments (order_id);
create index shipments_status_idx on public.shipments (status, created_at desc);
create unique index shipments_tracking_idx on public.shipments (courier, tracking_no) where tracking_no is not null;

create table public.invoices (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders(id) on delete restrict,
  kind          text not null default 'invoice' check (kind in ('invoice','credit_note')),
  provider      text not null,
  provider_id   text,
  invoice_no    text,
  zatca_uuid    uuid,
  zatca_status  text not null default 'pending' check (zatca_status in ('pending','reported','cleared','rejected')),
  pdf_path      text,
  total_halalas int not null,
  vat_halalas   int not null,
  issued_at     timestamptz,
  created_at    timestamptz not null default now()
);
create index invoices_order_idx on public.invoices (order_id);
create unique index invoices_one_per_order_idx on public.invoices (order_id) where kind = 'invoice';

create table public.bulk_inquiries (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null default 'bulk' check (kind in ('bulk','partner')),
  company      text not null,
  contact_name text not null,
  phone_e164   text not null,
  email        text,
  tag_type     text references public.tag_types(key) on delete set null,
  quantity     int check (quantity > 0),
  message      text check (char_length(message) <= 2000),
  status       public.request_status not null default 'new',
  assigned_to  uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index bulk_inquiries_type_idx on public.bulk_inquiries (tag_type) where tag_type is not null;
create index bulk_inquiries_status_idx on public.bulk_inquiries (status, created_at desc);

-- ---------------------------------------------------------------------
-- 6. TAGS
-- ---------------------------------------------------------------------
create table public.tag_batches (
  id            uuid primary key default gen_random_uuid(),
  batch_no      text not null unique default ('B-' || nextval('public.batch_no_seq')),
  tag_type      text not null references public.tag_types(key),
  form          text not null default 'sticker',
  quantity      int not null check (quantity between 1 and 20000),
  status        public.batch_status not null default 'queued',
  design_key    text not null default 'classic',
  sticker_mm    jsonb not null default '{"w":80,"h":100,"bleed":2}',
  print_pdf_path text,
  print_csv_path text,
  files_expire_at timestamptz,
  error         text,
  created_by    uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index tag_batches_type_idx on public.tag_batches (tag_type);
create index tag_batches_created_idx on public.tag_batches (created_at desc);

-- What the tag is attached to: a car, a motorbike, a door, a pet, a bag.
create table public.assets (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references public.profiles(id) on delete cascade,
  type          text not null references public.tag_types(key),
  nickname      text not null check (char_length(nickname) <= 60),
  details       text check (char_length(details) <= 200), -- pet breed, bag colour, flat number
  make          text check (char_length(make) <= 60),
  model         text check (char_length(model) <= 60),
  colour        text check (char_length(colour) <= 30),
  plate_digits  text check (plate_digits ~ '^[0-9]{1,4}$'),
  plate_letters_en text check (plate_letters_en ~ '^[A-Z]{1,3}$'),
  plate_letters_ar text check (char_length(plate_letters_ar) <= 6),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index assets_type_idx on public.assets (type);
create index assets_owner_idx on public.assets (owner_id, created_at desc);

create table public.tags (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique default public.gen_tag_code(),
  pin_hash       text not null,            -- HMAC-SHA256(server pepper, code || pin)
  pin_attempts   int not null default 0,
  pin_locked_until timestamptz,
  type           text not null references public.tag_types(key),
  form           text not null default 'sticker',
  status         public.tag_status not null default 'generated',
  is_etag        boolean not null default false,
  batch_id       uuid references public.tag_batches(id) on delete set null,
  order_item_id  uuid references public.order_items(id) on delete set null,
  owner_id       uuid references public.profiles(id) on delete set null,
  asset_id       uuid references public.assets(id) on delete set null,
  scan_count     int not null default 0,
  last_scanned_at timestamptz,
  activated_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (status not in ('active','paused','lost') or owner_id is not null)
);
create index tags_owner_idx      on public.tags (owner_id, activated_at desc) where owner_id is not null;
create index tags_batch_idx      on public.tags (batch_id);
create index tags_asset_idx      on public.tags (asset_id) where asset_id is not null;
create index tags_order_item_idx on public.tags (order_item_id) where order_item_id is not null;
create index tags_type_idx       on public.tags (type, created_at desc, id desc);
create index tags_status_idx     on public.tags (status, created_at desc, id desc);
create index tags_created_idx    on public.tags (created_at desc, id desc);
create index tags_code_trgm_idx  on public.tags using gin (code extensions.gin_trgm_ops);

create table public.tag_settings (
  tag_id          uuid primary key references public.tags(id) on delete cascade,
  allow_message   boolean not null default true,
  allow_call      boolean not null default false,
  allow_photo     boolean not null default true,
  quiet_from      time,
  quiet_to        time,
  status_message  text check (char_length(status_message) <= 140),
  status_until    timestamptz,
  show_emergency  boolean not null default true,
  show_medical    boolean not null default false,
  updated_at      timestamptz not null default now()
);

create table public.emergency_contacts (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles(id) on delete cascade,
  name        text not null check (char_length(name) <= 80),
  relation    text check (char_length(relation) <= 40),
  phone_e164  text not null check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  priority    int not null default 1 check (priority between 1 and 5),
  gets_normal_alerts boolean not null default false, -- e.g. a spouse who also drives the car
  verified_at timestamptz,                -- contact confirmed they agree
  opted_out_at timestamptz,
  created_at  timestamptz not null default now(),
  unique (owner_id, phone_e164)
);

-- Sensitive data. Ciphertext only. Keep this table empty until the legal
-- check in docs/COMPLIANCE.md is done.
create table public.medical_profiles (
  owner_id    uuid primary key references public.profiles(id) on delete cascade,
  ciphertext  bytea not null,
  iv          bytea not null,
  auth_tag    bytea not null,
  key_version int not null default 1,
  consent_id  uuid not null references public.consents(id) on delete restrict,
  updated_at  timestamptz not null default now()
);
create index medical_profiles_consent_idx on public.medical_profiles (consent_id);

create table public.tag_transfers (
  id           uuid primary key default gen_random_uuid(),
  tag_id       uuid not null references public.tags(id) on delete cascade,
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_phone     text not null,
  to_user_id   uuid references public.profiles(id) on delete set null,
  token_hash   text not null unique,
  status       public.transfer_status not null default 'pending',
  expires_at   timestamptz not null default now() + interval '48 hours',
  created_at   timestamptz not null default now()
);
create unique index tag_transfers_one_open_idx on public.tag_transfers (tag_id) where status = 'pending';
create index tag_transfers_from_idx on public.tag_transfers (from_user_id);
create index tag_transfers_to_idx on public.tag_transfers (to_user_id) where to_user_id is not null;

-- Istimara, insurance, periodic inspection and service reminders.
create table public.reminders (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles(id) on delete cascade,
  asset_id    uuid not null references public.assets(id) on delete cascade,
  kind        text not null check (kind in ('registration','insurance','inspection','service','other')),
  due_on      date not null,
  notify_days_before int[] not null default '{30,7,1}',
  done_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index reminders_owner_idx on public.reminders (owner_id);
create index reminders_asset_idx on public.reminders (asset_id);
create index reminders_due_idx on public.reminders (due_on) where done_at is null;

-- A shareable "car for sale" page. The buyer contacts the owner through the tag.
create table public.sale_listings (
  id             uuid primary key default gen_random_uuid(),
  asset_id       uuid not null unique references public.assets(id) on delete cascade,
  owner_id       uuid not null references public.profiles(id) on delete cascade,
  slug           text not null unique default lower(public.gen_tag_code(12)),
  price_halalas  bigint check (price_halalas >= 0),
  year           smallint check (year between 1950 and 2100),
  mileage_km     int check (mileage_km >= 0),
  city           text check (char_length(city) <= 60),
  description    text check (char_length(description) <= 2000),
  image_paths    text[] not null default '{}' check (cardinality(image_paths) <= 12),
  is_published   boolean not null default false,
  expires_at     timestamptz not null default now() + interval '60 days',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index sale_listings_owner_idx on public.sale_listings (owner_id);

-- ---------------------------------------------------------------------
-- 7. SCANS, MESSAGES, CALLS, EMERGENCIES
-- ---------------------------------------------------------------------
create table public.scan_events (
  id          bigint generated always as identity primary key,
  tag_id      uuid not null references public.tags(id) on delete cascade,
  visitor_hash text,                       -- salted hash of IP + browser, salt rotates daily
  device      text,
  city        text,
  country     char(2),
  created_at  timestamptz not null default now()
);
create index scan_events_tag_idx on public.scan_events (tag_id, id desc);
create index scan_events_time_brin on public.scan_events using brin (created_at);

create table public.contact_sessions (
  id              uuid primary key default gen_random_uuid(),
  tag_id          uuid not null references public.tags(id) on delete cascade,
  owner_id        uuid not null references public.profiles(id) on delete cascade,
  token_hash      text not null unique,    -- scanner's only key to this conversation
  reason          text not null references public.contact_reasons(key),
  status          public.session_status not null default 'open',
  scanner_locale  public.app_locale not null default 'ar',
  scanner_phone_enc bytea,                 -- only if the scanner asks for a call
  visitor_hash    text,
  delivered_at    timestamptz,
  acknowledged_at timestamptz,
  expires_at      timestamptz not null default now() + interval '24 hours',
  created_at      timestamptz not null default now()
);
create index contact_sessions_owner_idx on public.contact_sessions (owner_id, created_at desc, id desc);
create index contact_sessions_reason_idx on public.contact_sessions (reason);
create index contact_sessions_tag_idx   on public.contact_sessions (tag_id, created_at desc);
create index contact_sessions_open_idx  on public.contact_sessions (expires_at) where status in ('open','delivered','acknowledged');

create table public.contact_messages (
  id              bigint generated always as identity primary key,
  session_id      uuid not null references public.contact_sessions(id) on delete cascade,
  sender          public.message_sender not null,
  preset_key      text,
  body            text check (char_length(body) <= 500),
  attachment_path text,
  created_at      timestamptz not null default now(),
  check (preset_key is not null or body is not null or attachment_path is not null)
);
create index contact_messages_session_idx on public.contact_messages (session_id, id);

create table public.call_sessions (
  id                  uuid primary key default gen_random_uuid(),
  session_id          uuid not null references public.contact_sessions(id) on delete cascade,
  provider            text not null default 'unifonic',
  provider_session_id text,
  proxy_number        text,
  status              text not null default 'created' check (status in ('created','ringing','answered','completed','no_answer','failed','expired')),
  duration_seconds    int,
  expires_at          timestamptz not null,
  created_at          timestamptz not null default now()
);
create index call_sessions_session_idx on public.call_sessions (session_id);
create unique index call_sessions_provider_idx on public.call_sessions (provider, provider_session_id) where provider_session_id is not null;

create table public.emergency_alerts (
  id              uuid primary key default gen_random_uuid(),
  session_id      uuid not null references public.contact_sessions(id) on delete cascade,
  tag_id          uuid not null references public.tags(id) on delete cascade,
  lat             numeric(9,6) check (lat between -90 and 90),
  lng             numeric(9,6) check (lng between -180 and 180),
  accuracy_m      int,
  note            text check (char_length(note) <= 300),
  acknowledged_by text,
  acknowledged_at timestamptz,
  created_at      timestamptz not null default now()
);
create index emergency_alerts_tag_idx on public.emergency_alerts (tag_id, created_at desc);
create index emergency_alerts_session_idx on public.emergency_alerts (session_id);
create index emergency_alerts_open_idx on public.emergency_alerts (created_at) where acknowledged_at is null;

create table public.blocked_visitors (
  tag_id       uuid not null references public.tags(id) on delete cascade,
  visitor_hash text not null,
  created_at   timestamptz not null default now(),
  primary key (tag_id, visitor_hash)
);

create table public.abuse_reports (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid references public.contact_sessions(id) on delete set null,
  tag_id     uuid references public.tags(id) on delete set null,
  reported_by text not null check (reported_by in ('owner','scanner')),
  reason     text not null,
  details    text check (char_length(details) <= 1000),
  status     public.request_status not null default 'new',
  created_at timestamptz not null default now()
);
create index abuse_reports_status_idx on public.abuse_reports (status, created_at desc);
create index abuse_reports_session_idx on public.abuse_reports (session_id);
create index abuse_reports_tag_idx on public.abuse_reports (tag_id);

-- ---------------------------------------------------------------------
-- 8. NOTIFICATIONS, QUEUE HAND-OFF, WEBHOOKS
-- ---------------------------------------------------------------------
create table public.message_templates (
  id            uuid primary key default gen_random_uuid(),
  key           text not null,
  channel       public.notify_channel not null,
  locale        public.app_locale not null,
  subject       text,
  body          text not null,             -- {{placeholders}}
  provider_name text,                      -- approved WhatsApp template name
  is_approved   boolean not null default false,
  updated_at    timestamptz not null default now(),
  unique (key, channel, locale)
);

create table public.notifications (
  id                  uuid primary key default gen_random_uuid(),
  dedupe_key          text not null unique, -- stops the same alert being sent twice
  user_id             uuid references public.profiles(id) on delete cascade,
  session_id          uuid references public.contact_sessions(id) on delete set null,
  order_id            uuid references public.orders(id) on delete set null,
  channel             public.notify_channel not null,
  template_key        text not null,
  payload             jsonb not null default '{}', -- no phone numbers, no medical data
  status              public.notify_status not null default 'queued',
  provider            text,
  provider_message_id text,
  attempts            int not null default 0,
  last_error          text,
  cost_halalas        numeric(10,3),
  read_at             timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index notifications_user_idx     on public.notifications (user_id, created_at desc, id desc);
create index notifications_provider_idx on public.notifications (provider_message_id) where provider_message_id is not null;
create index notifications_failed_idx   on public.notifications (created_at desc) where status = 'failed';
create index notifications_session_idx  on public.notifications (session_id) where session_id is not null;
create index notifications_order_idx    on public.notifications (order_id) where order_id is not null;

-- Written in the same transaction as the business change, then moved to
-- BullMQ by the worker. An event is never lost if Redis is down.
create table public.outbox_events (
  id           bigint generated always as identity primary key,
  topic        text not null,
  payload      jsonb not null,
  priority     int not null default 5,     -- 1 = emergency
  attempts     int not null default 0,
  locked_until timestamptz,
  processed_at timestamptz,
  created_at   timestamptz not null default now()
);
create index outbox_pending_idx on public.outbox_events (priority, id) where processed_at is null;

create table public.webhook_events (
  id           bigint generated always as identity primary key,
  provider     text not null,
  event_id     text not null,
  event_type   text,
  payload      jsonb not null,
  processed_at timestamptz,
  error        text,
  created_at   timestamptz not null default now(),
  unique (provider, event_id)
);
create index webhook_events_pending_idx on public.webhook_events (id) where processed_at is null;

-- ---------------------------------------------------------------------
-- 9. CONTENT, SUPPORT, SETTINGS, AUDIT
-- ---------------------------------------------------------------------
create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  order_item_id uuid not null unique references public.order_items(id) on delete cascade, -- verified buyers only
  product_id    uuid not null references public.products(id) on delete cascade,
  user_id       uuid references public.profiles(id) on delete set null,
  display_name  text not null check (char_length(display_name) <= 60),
  rating        smallint not null check (rating between 1 and 5),
  body          text check (char_length(body) <= 1000),
  locale        public.app_locale not null,
  status        public.review_status not null default 'pending',
  is_featured   boolean not null default false,
  created_at    timestamptz not null default now()
);
create index reviews_product_idx on public.reviews (product_id, created_at desc) where status = 'approved';
create index reviews_status_idx on public.reviews (status, created_at desc);
create index reviews_user_idx on public.reviews (user_id);

create table public.blog_posts (
  id           uuid primary key default gen_random_uuid(),
  locale       public.app_locale not null,
  slug         text not null,
  group_id     uuid not null default gen_random_uuid(), -- same article in other languages
  title        text not null check (char_length(title) <= 160),
  excerpt      text check (char_length(excerpt) <= 300),
  body_md      text not null default '',
  cover_path   text,
  cover_alt    text,
  seo          jsonb not null default '{}',
  status       public.publish_status not null default 'draft',
  published_at timestamptz,
  author_id    uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (locale, slug),
  unique (group_id, locale)
);
create index blog_posts_live_idx on public.blog_posts (locale, published_at desc, id desc) where status = 'published';
create index blog_posts_title_trgm_idx on public.blog_posts using gin (title extensions.gin_trgm_ops);
create index blog_posts_author_idx on public.blog_posts (author_id);

create table public.faqs (
  id         uuid primary key default gen_random_uuid(),
  category   text not null default 'general',
  question   jsonb not null,
  answer     jsonb not null,
  sort_order int not null default 0,
  is_active  boolean not null default true
);
create index faqs_active_idx on public.faqs (category, sort_order) where is_active;

-- Homepage blocks: staff can edit text, reorder and hide without a deploy.
create table public.page_sections (
  id         uuid primary key default gen_random_uuid(),
  page       text not null default 'home',
  key        text not null,
  content    jsonb not null default '{}',
  sort_order int not null default 0,
  is_visible boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (page, key)
);

create table public.support_tickets (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references public.profiles(id) on delete set null,
  name       text not null,
  phone_e164 text,
  email      text,
  topic      text not null,
  message    text not null check (char_length(message) <= 3000),
  status     public.request_status not null default 'new',
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index support_tickets_status_idx on public.support_tickets (status, created_at desc);
create index support_tickets_user_idx on public.support_tickets (user_id);

create table public.site_settings (
  key        text primary key,
  value      jsonb not null,
  is_public  boolean not null default false,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.audit_logs (
  id         bigint generated always as identity primary key,
  actor_id   uuid,
  action     text not null,
  entity     text not null,
  entity_id  text,
  changes    jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_logs_entity_idx on public.audit_logs (entity, entity_id, id desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id, id desc);

-- One row per day so reports never scan the raw tables.
create table public.daily_stats (
  day             date primary key,
  orders_count    int not null default 0,
  revenue_halalas bigint not null default 0,
  activations     int not null default 0,
  scans           int not null default 0,
  alerts          int not null default 0,
  emergencies     int not null default 0,
  messages_sent   int not null default 0,
  messages_failed int not null default 0,
  updated_at      timestamptz not null default now()
);

-- Indexes for the remaining foreign keys, so deleting a user stays fast.
create index order_events_actor_idx     on public.order_events (actor_id)      where actor_id is not null;
create index refunds_created_by_idx     on public.refunds (created_by)         where created_by is not null;
create index bulk_inquiries_assigned_idx on public.bulk_inquiries (assigned_to) where assigned_to is not null;
create index tag_batches_created_by_idx on public.tag_batches (created_by)     where created_by is not null;
create index support_tickets_assigned_idx on public.support_tickets (assigned_to) where assigned_to is not null;
create index site_settings_updated_by_idx on public.site_settings (updated_by)  where updated_by is not null;

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['profiles','addresses','products','product_variants','carts','orders','payments',
    'shipments','tag_batches','assets','tags','tag_settings','medical_profiles','message_templates',
    'notifications','blog_posts','page_sections','site_settings','sale_listings'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 10. BUSINESS FUNCTIONS (service_role only)
--     They return {"ok": false, "error": "..."} for expected failures, so
--     counters such as pin_attempts are saved and not rolled back.
-- ---------------------------------------------------------------------

-- The only data a stranger may see. Never the owner's name, phone or full
-- plate. Which fields appear is decided by tag_types.public_fields.
create or replace function public.get_public_tag(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case
    when t.status in ('generated','printed','sold') then jsonb_build_object('state','not_activated','type',t.type)
    when t.status = 'retired' then jsonb_build_object('state','retired')
    when t.status = 'paused'  then jsonb_build_object('state','paused','type',t.type)
    else jsonb_build_object(
      'state', case when t.status = 'lost' then 'lost' else 'active' end,
      'type', t.type, 'type_name', y.name, 'title', y.scan_title, 'icon', y.icon,
      'details', (select coalesce(jsonb_object_agg(f.k, f.v), '{}') from (values
          ('nickname', a.nickname), ('make', a.make), ('model', a.model), ('colour', a.colour), ('details', a.details),
          ('plate_masked', repeat('•', greatest(char_length(a.plate_digits) - 2, 0)) || right(a.plate_digits, 2)),
          ('plate_letters_en', a.plate_letters_en), ('plate_letters_ar', a.plate_letters_ar)) f(k, v)
        where f.v is not null and (f.k = any (y.public_fields) or (f.k like 'plate%' and 'plate' = any (y.public_fields)))),
      'reasons', (select coalesce(jsonb_agg(jsonb_build_object('key', r.key, 'label', r.label, 'icon', r.icon) order by tr.sort_order), '[]')
          from public.tag_type_reasons tr join public.contact_reasons r on r.key = tr.reason
         where tr.tag_type = t.type and r.is_active and not r.is_emergency),
      'allow_message', s.allow_message, 'allow_call', s.allow_call, 'allow_photo', s.allow_photo,
      'show_emergency', s.show_emergency, 'has_medical', s.show_medical,
      'status_message', case when s.status_until is null or s.status_until > now() then s.status_message end
    ) end
  from public.tags t
  join public.tag_types y on y.key = t.type
  left join public.assets a on a.id = t.asset_id
  left join public.tag_settings s on s.tag_id = t.id
  where t.code = upper(p_code);
$$;

create or replace function public.record_scan(p_code text, p_visitor_hash text, p_device text, p_city text, p_country text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  update public.tags set scan_count = scan_count + 1, last_scanned_at = now()
   where code = upper(p_code) returning id into v_id;
  if v_id is not null then
    insert into public.scan_events (tag_id, visitor_hash, device, city, country)
    values (v_id, p_visitor_hash, p_device, p_city, p_country);
  end if;
end $$;

-- Five wrong PINs lock the tag for one hour.
create or replace function public.activate_tag(p_code text, p_pin_hash text, p_user_id uuid, p_asset_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare t public.tags;
begin
  select * into t from public.tags where code = upper(p_code) for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if t.status not in ('generated','printed','sold') then
    return jsonb_build_object('ok', false, 'error', 'already_activated');
  end if;
  if t.pin_locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'locked', 'until', t.pin_locked_until);
  end if;
  if not exists (select 1 from public.assets a where a.id = p_asset_id and a.owner_id = p_user_id and a.type = t.type) then
    return jsonb_build_object('ok', false, 'error', 'asset_mismatch');
  end if;
  if t.pin_hash <> p_pin_hash then
    update public.tags set
      pin_attempts = case when pin_attempts + 1 >= 5 then 0 else pin_attempts + 1 end,
      pin_locked_until = case when pin_attempts + 1 >= 5 then now() + interval '1 hour' end
    where id = t.id;
    return jsonb_build_object('ok', false, 'error', 'wrong_pin', 'attempts_left', 4 - t.pin_attempts);
  end if;
  update public.tags set status = 'active', owner_id = p_user_id, asset_id = p_asset_id,
    activated_at = now(), pin_attempts = 0, pin_locked_until = null where id = t.id;
  insert into public.tag_settings (tag_id) values (t.id) on conflict do nothing;
  insert into public.outbox_events (topic, payload) values ('tag.activated', jsonb_build_object('tag_id', t.id));
  return jsonb_build_object('ok', true, 'tag_id', t.id);
end $$;

-- Opens a conversation. Emergency goes to the front of the queue.
create or replace function public.open_contact_session(
  p_code text, p_reason text, p_token_hash text, p_visitor_hash text,
  p_locale public.app_locale, p_body text default null, p_attachment text default null,
  p_lat numeric default null, p_lng numeric default null, p_accuracy int default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare t public.tags; s public.tag_settings; rs public.contact_reasons; v_session uuid; v_alert uuid; v_now time; v_quiet boolean;
begin
  select * into t from public.tags where code = upper(p_code) and status in ('active','lost');
  if not found then return jsonb_build_object('ok', false, 'error', 'unavailable'); end if;
  select * into s from public.tag_settings where tag_id = t.id;
  select r.* into rs from public.contact_reasons r where r.key = p_reason and r.is_active
    and (r.is_emergency or exists (select 1 from public.tag_type_reasons x where x.tag_type = t.type and x.reason = r.key));
  if not found then return jsonb_build_object('ok', false, 'error', 'bad_reason'); end if;

  -- A blocked visitor can still raise an emergency.
  if not rs.is_emergency then
    if exists (select 1 from public.blocked_visitors b where b.tag_id = t.id and b.visitor_hash = p_visitor_hash) then
      return jsonb_build_object('ok', false, 'error', 'blocked');
    end if;
    if not s.allow_message then return jsonb_build_object('ok', false, 'error', 'messages_off'); end if;
  end if;

  insert into public.contact_sessions (tag_id, owner_id, token_hash, reason, scanner_locale, visitor_hash)
  values (t.id, t.owner_id, p_token_hash, p_reason, p_locale, p_visitor_hash) returning id into v_session;
  insert into public.contact_messages (session_id, sender, preset_key, body, attachment_path)
  values (v_session, 'scanner', p_reason, nullif(p_body,''), p_attachment);

  if rs.is_emergency then
    insert into public.emergency_alerts (session_id, tag_id, lat, lng, accuracy_m, note)
    values (v_session, t.id, p_lat, p_lng, p_accuracy, left(p_body, 300)) returning id into v_alert;
    insert into public.outbox_events (topic, payload, priority)
    values ('emergency.raised', jsonb_build_object('session_id', v_session, 'alert_id', v_alert), 1);
  else
    v_now := (now() at time zone 'Asia/Riyadh')::time;
    v_quiet := not rs.is_urgent and s.quiet_from is not null and s.quiet_to is not null and
      case when s.quiet_from <= s.quiet_to then v_now >= s.quiet_from and v_now < s.quiet_to
           else v_now >= s.quiet_from or v_now < s.quiet_to end;
    insert into public.outbox_events (topic, payload, priority)
    values ('contact.opened', jsonb_build_object('session_id', v_session, 'quiet', v_quiet), 2);
  end if;
  return jsonb_build_object('ok', true, 'session_id', v_session);
end $$;

-- New owner accepts. Old owner's data never travels with the tag.
create or replace function public.accept_tag_transfer(p_token_hash text, p_user_id uuid, p_user_phone text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare x public.tag_transfers;
begin
  select * into x from public.tag_transfers where token_hash = p_token_hash for update;
  if not found or x.status <> 'pending' then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
  if x.expires_at < now() then
    update public.tag_transfers set status = 'expired' where id = x.id;
    return jsonb_build_object('ok', false, 'error', 'expired');
  end if;
  if x.to_phone <> p_user_phone then return jsonb_build_object('ok', false, 'error', 'wrong_phone'); end if;
  update public.tags set owner_id = p_user_id, asset_id = null, status = 'paused' where id = x.tag_id and owner_id = x.from_user_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
  delete from public.tag_settings where tag_id = x.tag_id;
  insert into public.tag_settings (tag_id) values (x.tag_id);
  delete from public.blocked_visitors where tag_id = x.tag_id;
  delete from public.scan_events where tag_id = x.tag_id;
  update public.contact_sessions set status = 'expired' where tag_id = x.tag_id and status in ('open','delivered','acknowledged');
  update public.tag_transfers set status = 'accepted', to_user_id = p_user_id where id = x.id;
  return jsonb_build_object('ok', true, 'tag_id', x.tag_id);
end $$;

-- Prices, stock, discount and delivery are all recalculated here. Nothing
-- sent by the browser is trusted. Safe to retry with the same key.
create or replace function public.place_order(
  p_cart_id uuid, p_idempotency_key text, p_user_id uuid, p_name text, p_phone text, p_email text,
  p_address jsonb, p_method public.payment_method, p_locale public.app_locale, p_utm jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  o public.orders; r record; d public.discount_codes; z public.shipping_zones;
  v_code text; v_sub int := 0; v_disc int := 0; v_ship int; v_cod int := 0; v_total int; v_vat int; v_vat_pct int;
  v_free boolean := false;
begin
  select * into o from public.orders where idempotency_key = p_idempotency_key;
  if found then return jsonb_build_object('ok', true, 'order_id', o.id, 'order_no', o.order_no, 'total', o.total_halalas, 'replayed', true); end if;

  -- Same cart submitted twice at once: the second waits here.
  select discount_code into v_code from public.carts where id = p_cart_id for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'cart_not_found'); end if;
  select * into o from public.orders where idempotency_key = p_idempotency_key;
  if found then return jsonb_build_object('ok', true, 'order_id', o.id, 'order_no', o.order_no, 'total', o.total_halalas, 'replayed', true); end if;

  -- Lock variants in a fixed order so two checkouts cannot deadlock.
  for r in select v.id, v.sku, v.stock_qty, v.price_halalas, v.is_active and p.is_active as live, ci.qty
             from public.cart_items ci
             join public.product_variants v on v.id = ci.variant_id
             join public.products p on p.id = v.product_id
            where ci.cart_id = p_cart_id order by v.id for update of v loop
    if not r.live then return jsonb_build_object('ok', false, 'error', 'unavailable', 'sku', r.sku); end if;
    if r.stock_qty < r.qty then return jsonb_build_object('ok', false, 'error', 'out_of_stock', 'sku', r.sku, 'left', r.stock_qty); end if;
    v_sub := v_sub + r.price_halalas * r.qty;
  end loop;
  if v_sub = 0 then return jsonb_build_object('ok', false, 'error', 'cart_empty'); end if;

  -- Only methods switched on in Settings > Payments are accepted.
  if not coalesce((select (value ->> p_method::text)::boolean from public.site_settings where key = 'payment_methods'), false) then
    return jsonb_build_object('ok', false, 'error', 'payment_method_off');
  end if;

  if v_code is not null then
    select * into d from public.discount_codes where code = upper(v_code) for update;
    if not found or not d.is_active or d.starts_at > now() or d.ends_at < now()
       or d.used_count >= d.max_uses or v_sub < d.min_order_halalas
       or (select count(*) from public.discount_redemptions x where x.code_id = d.id and x.phone_e164 = p_phone) >= d.max_uses_per_phone
    then return jsonb_build_object('ok', false, 'error', 'discount_invalid'); end if;
    v_disc := case d.type when 'percent' then round(v_sub * d.value / 100.0)::int when 'fixed' then least(d.value, v_sub) else 0 end;
    v_free := d.type = 'free_shipping';
  end if;

  select * into z from public.shipping_zones
   where is_active and (lower(p_address->>'city') = any (cities) or cities = '{}')
   order by (cities = '{}') limit 1;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_delivery'); end if;
  v_ship := case when v_free or v_sub - v_disc >= z.free_over_halalas then 0 else z.fee_halalas end;
  if p_method = 'cod' then
    if not z.cod_enabled then return jsonb_build_object('ok', false, 'error', 'cod_unavailable'); end if;
    v_cod := z.cod_fee_halalas;
  end if;

  v_total := v_sub - v_disc + v_ship + v_cod;
  select coalesce((value #>> '{}')::int, 0) into v_vat_pct from public.site_settings where key = 'vat_percent';
  v_vat := round(v_total * coalesce(v_vat_pct, 0) / (100.0 + coalesce(v_vat_pct, 0)))::int;

  insert into public.orders (user_id, idempotency_key, status, payment_method, contact_name, contact_phone, contact_email,
      shipping_address, locale, subtotal_halalas, discount_halalas, shipping_halalas, cod_fee_halalas, total_halalas, vat_halalas,
      discount_code_id, utm, expires_at)
  values (p_user_id, p_idempotency_key, case when p_method = 'cod' then 'confirmed' else 'pending_payment' end::public.order_status,
      p_method, p_name, p_phone, p_email, p_address, p_locale, v_sub, v_disc, v_ship, v_cod, v_total, v_vat,
      d.id, coalesce(p_utm, '{}'), case when p_method = 'cod' then null else now() + interval '45 minutes' end)
  returning * into o;

  insert into public.order_items (order_id, variant_id, sku, name, contents, tags_count, qty, unit_price_halalas, line_total_halalas)
  select o.id, v.id, v.sku,
         jsonb_build_object('ar', concat_ws(' - ', p.name->>'ar', v.name->>'ar'),
                            'en', concat_ws(' - ', p.name->>'en', v.name->>'en')),
         (select coalesce(jsonb_agg(jsonb_build_object('tag_type', c.tag_type, 'form', c.form, 'qty', c.qty)), '[]') from public.variant_contents c where c.variant_id = v.id),
         ci.qty * (select coalesce(sum(c.qty), 0) from public.variant_contents c where c.variant_id = v.id)::int, ci.qty, v.price_halalas, v.price_halalas * ci.qty
    from public.cart_items ci join public.product_variants v on v.id = ci.variant_id join public.products p on p.id = v.product_id
   where ci.cart_id = p_cart_id;
  update public.product_variants v set stock_qty = v.stock_qty - ci.qty
    from public.cart_items ci where ci.cart_id = p_cart_id and ci.variant_id = v.id;

  if d.id is not null then
    update public.discount_codes set used_count = used_count + 1 where id = d.id;
    insert into public.discount_redemptions (code_id, order_id, phone_e164) values (d.id, o.id, p_phone);
  end if;
  insert into public.payments (order_id, provider, method, amount_halalas)
  values (o.id, case p_method when 'cod' then 'cod' else 'unassigned' end, p_method, v_total);
  insert into public.order_events (order_id, event, actor_id) values (o.id, 'placed', p_user_id);
  if p_method = 'cod' then
    insert into public.outbox_events (topic, payload) values ('order.confirmed', jsonb_build_object('order_id', o.id));
  end if;
  delete from public.cart_items where cart_id = p_cart_id;
  update public.carts set discount_code = null where id = p_cart_id;
  return jsonb_build_object('ok', true, 'order_id', o.id, 'order_no', o.order_no, 'total', v_total, 'replayed', false);
end $$;

-- Call only after the server has fetched the payment from the provider.
create or replace function public.mark_order_paid(p_order_id uuid, p_provider text, p_provider_payment_id text, p_amount int, p_raw jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if o.payment_status = 'paid' then return jsonb_build_object('ok', true, 'already', true); end if;
  if p_amount <> o.total_halalas then
    insert into public.order_events (order_id, event, data) values (o.id, 'amount_mismatch', jsonb_build_object('got', p_amount, 'expected', o.total_halalas));
    return jsonb_build_object('ok', false, 'error', 'amount_mismatch');
  end if;
  update public.payments set status = 'paid', provider = p_provider, provider_payment_id = p_provider_payment_id, paid_at = now(), raw = p_raw
   where id = (select id from public.payments where order_id = o.id order by created_at desc limit 1);
  if o.status = 'cancelled' then
    -- Paid after the 45 minute hold ended: staff must refund or re-open.
    update public.orders set payment_status = 'paid' where id = o.id;
    insert into public.order_events (order_id, event) values (o.id, 'paid_after_cancel');
    insert into public.outbox_events (topic, payload, priority) values ('order.paid_after_cancel', jsonb_build_object('order_id', o.id), 2);
    return jsonb_build_object('ok', true, 'needs_review', true);
  end if;
  update public.orders set payment_status = 'paid', expires_at = null,
    status = case when status = 'pending_payment' then 'confirmed'::public.order_status else status end where id = o.id;
  insert into public.order_events (order_id, event) values (o.id, 'paid');
  if o.status = 'pending_payment' then
    insert into public.outbox_events (topic, payload) values ('order.confirmed', jsonb_build_object('order_id', o.id));
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- Puts stock and the discount use back.
create or replace function public.cancel_order(p_order_id uuid, p_actor uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if o.status not in ('pending_payment','confirmed','processing') then
    return jsonb_build_object('ok', false, 'error', 'too_late'); end if;
  update public.product_variants v set stock_qty = v.stock_qty + x.qty
    from (select variant_id, sum(qty)::int qty from public.order_items where order_id = o.id group by variant_id) x where v.id = x.variant_id;
  delete from public.discount_redemptions where order_id = o.id;
  update public.discount_codes set used_count = greatest(used_count - 1, 0) where id = o.discount_code_id;
  update public.orders set status = 'cancelled', expires_at = null where id = o.id;
  insert into public.order_events (order_id, event, data, actor_id) values (o.id, 'cancelled', jsonb_build_object('reason', p_reason), p_actor);
  insert into public.outbox_events (topic, payload) values ('order.cancelled', jsonb_build_object('order_id', o.id));
  return jsonb_build_object('ok', true, 'refund_needed', o.payment_status = 'paid');
end $$;

-- Staff scan the tags they put in the box. Types and counts must match the
-- order exactly, and a tag can only ever belong to one order.
create or replace function public.pack_order(p_order_id uuid, p_codes text[], p_actor uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders; v_codes text[]; v_found int; n record; v_got int;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if o.status not in ('confirmed','processing') then return jsonb_build_object('ok', false, 'error', 'wrong_status'); end if;
  select array_agg(distinct upper(trim(c))) into v_codes from unnest(p_codes) c;
  perform 1 from public.tags where code = any (v_codes) order by id for update;
  -- Packing again replaces the earlier choice.
  update public.tags set order_item_id = null, status = 'printed'
   where status = 'sold' and order_item_id in (select id from public.order_items where order_id = o.id);
  select count(*) into v_found from public.tags where code = any (v_codes) and status in ('generated','printed') and order_item_id is null;
  if v_found <> coalesce(cardinality(v_codes), 0) then
    raise exception 'tag_unavailable' using errcode = 'P0001';
  end if;
  for n in select i.id as item_id, c->>'tag_type' as t, c->>'form' as f, i.qty * (c->>'qty')::int as need
             from public.order_items i cross join lateral jsonb_array_elements(i.contents) c where i.order_id = o.id loop
    with pick as (select id from public.tags where code = any (v_codes) and order_item_id is null and type = n.t and form = n.f limit n.need)
    update public.tags t set order_item_id = n.item_id, status = 'sold' from pick where t.id = pick.id;
    get diagnostics v_got = row_count;
    if v_got <> n.need then raise exception 'wrong_tags' using errcode = 'P0001'; end if;
  end loop;
  if exists (select 1 from public.tags where code = any (v_codes) and order_item_id is null) then
    raise exception 'too_many_tags' using errcode = 'P0001';
  end if;
  update public.orders set status = 'processing' where id = o.id;
  insert into public.order_events (order_id, event, data, actor_id) values (o.id, 'packed', jsonb_build_object('tags', cardinality(v_codes)), p_actor);
  return jsonb_build_object('ok', true, 'tags', cardinality(v_codes));
exception when sqlstate 'P0001' then
  return jsonb_build_object('ok', false, 'error', sqlerrm); -- everything above is undone
end $$;

-- Only sensible moves are allowed. Cancelling uses cancel_order.
create or replace function public.set_order_status(p_order_id uuid, p_status public.order_status, p_actor uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders; v_need int; v_have int;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if not ((o.status = 'confirmed' and p_status = 'processing') or (o.status = 'processing' and p_status = 'shipped')
       or (o.status = 'shipped' and p_status in ('delivered','returned')) or (o.status = 'delivered' and p_status = 'returned')
       or (o.status = 'returned' and p_status = 'refunded')) then
    return jsonb_build_object('ok', false, 'error', 'move_not_allowed', 'from', o.status);
  end if;
  if p_status = 'shipped' then
    select coalesce(sum(tags_count), 0) into v_need from public.order_items where order_id = o.id;
    select count(*) into v_have from public.tags where order_item_id in (select id from public.order_items where order_id = o.id);
    if v_have <> v_need then return jsonb_build_object('ok', false, 'error', 'not_packed', 'need', v_need, 'have', v_have); end if;
  end if;
  update public.orders set status = p_status where id = o.id;
  if p_status = 'delivered' and o.payment_method = 'cod' and o.payment_status = 'pending' then
    update public.payments set status = 'paid', paid_at = now() where order_id = o.id and provider = 'cod';
    update public.orders set payment_status = 'paid' where id = o.id;
  end if;
  insert into public.order_events (order_id, event, actor_id) values (o.id, p_status::text, p_actor);
  insert into public.outbox_events (topic, payload) values ('order.' || p_status::text, jsonb_build_object('order_id', o.id));
  return jsonb_build_object('ok', true);
end $$;

-- Worker takes a group of events; other workers skip them.
create or replace function public.claim_outbox(p_limit int default 50) returns setof public.outbox_events
language sql volatile security definer set search_path = '' as $$
  update public.outbox_events e set locked_until = now() + interval '60 seconds', attempts = e.attempts + 1
   where e.id in (select id from public.outbox_events
                   where processed_at is null and (locked_until is null or locked_until < now()) and attempts < 20
                   order by priority, id limit p_limit for update skip locked)
  returning e.*;
$$;

-- Admin lists: search, filter and paging happen in the database. Pass the
-- last row's created_at and id to get the next page. Only the filters that
-- are used are added to the query, so Postgres can pick the right index.
-- Values are always bound with USING, never joined into the text.
create or replace function public.admin_list_orders(
  p_search text default null, p_status public.order_status default null, p_from timestamptz default null, p_to timestamptz default null,
  p_cursor_at timestamptz default null, p_cursor_id uuid default null, p_limit int default 25)
returns table (id uuid, order_no text, status public.order_status, payment_status public.payment_status, payment_method public.payment_method,
               contact_name text, contact_phone text, city text, total_halalas int, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare q text := '%' || replace(replace(replace(p_search, '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  return query execute
    'select o.id, o.order_no, o.status, o.payment_status, o.payment_method, o.contact_name, o.contact_phone,
            o.shipping_address->>''city'', o.total_halalas, o.created_at from public.orders o where true'
    || case when p_status is not null then ' and o.status = $1' else '' end
    || case when p_from is not null then ' and o.created_at >= $2' else '' end
    || case when p_to is not null then ' and o.created_at < $3' else '' end
    || case when p_search is not null then ' and (o.order_no ilike $4 or o.contact_name ilike $4 or o.contact_phone ilike $4)' else '' end
    || case when p_cursor_at is not null then ' and (o.created_at, o.id) < ($5, $6)' else '' end
    || ' order by o.created_at desc, o.id desc limit $7'
  using p_status, p_from, p_to, q, p_cursor_at, p_cursor_id, least(greatest(p_limit, 1), 100);
end $$;

create or replace function public.admin_list_tags(
  p_search text default null, p_status public.tag_status default null, p_type text default null, p_batch uuid default null,
  p_cursor_at timestamptz default null, p_cursor_id uuid default null, p_limit int default 25)
returns table (id uuid, code text, type text, status public.tag_status, batch_no text, owner_name text,
               scan_count int, last_scanned_at timestamptz, activated_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare q text := '%' || replace(replace(replace(p_search, '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  return query execute
    'select t.id, t.code, t.type, t.status, b.batch_no, p.full_name, t.scan_count, t.last_scanned_at, t.activated_at, t.created_at
       from public.tags t
       left join public.tag_batches b on b.id = t.batch_id
       left join public.profiles p on p.id = t.owner_id where true'
    || case when p_status is not null then ' and t.status = $1' else '' end
    || case when p_type is not null then ' and t.type = $2' else '' end
    || case when p_batch is not null then ' and t.batch_id = $3' else '' end
    || case when p_search is not null then ' and t.code ilike $4' else '' end
    || case when p_cursor_at is not null then ' and (t.created_at, t.id) < ($5, $6)' else '' end
    || ' order by t.created_at desc, t.id desc limit $7'
  using p_status, p_type, p_batch, q, p_cursor_at, p_cursor_id, least(greatest(p_limit, 1), 100);
end $$;

-- Run every 10 minutes for today, and once after midnight for yesterday.
create or replace function public.refresh_daily_stats(p_day date) returns void
language plpgsql security definer set search_path = '' as $$
declare a timestamptz := (p_day::timestamp at time zone 'Asia/Riyadh'); b timestamptz := ((p_day + 1)::timestamp at time zone 'Asia/Riyadh');
begin
  insert into public.daily_stats as s (day, orders_count, revenue_halalas, activations, scans, alerts, emergencies, messages_sent, messages_failed)
  values (p_day,
    (select count(*) from public.orders where created_at >= a and created_at < b and status not in ('pending_payment','cancelled')),
    (select coalesce(sum(amount_halalas - refunded_halalas), 0) from public.payments where paid_at >= a and paid_at < b),
    (select count(*) from public.tags where activated_at >= a and activated_at < b),
    (select count(*) from public.scan_events where created_at >= a and created_at < b),
    (select count(*) from public.contact_sessions where created_at >= a and created_at < b),
    (select count(*) from public.emergency_alerts where created_at >= a and created_at < b),
    (select count(*) from public.notifications where created_at >= a and created_at < b and status in ('sent','delivered','read')),
    (select count(*) from public.notifications where created_at >= a and created_at < b and status = 'failed'))
  on conflict (day) do update set orders_count = excluded.orders_count, revenue_halalas = excluded.revenue_halalas,
    activations = excluded.activations, scans = excluded.scans, alerts = excluded.alerts, emergencies = excluded.emergencies,
    messages_sent = excluded.messages_sent, messages_failed = excluded.messages_failed, updated_at = now();
end $$;

-- ---------------------------------------------------------------------
-- 11. ROW LEVEL SECURITY AND GRANTS
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on function public.is_staff(public.staff_role[]) to authenticated, anon;

-- Public catalogue and content
grant select on public.tag_types, public.contact_reasons, public.tag_type_reasons, public.variant_contents,
  public.products, public.product_variants, public.product_images, public.shipping_zones,
  public.faqs, public.page_sections, public.blog_posts to anon, authenticated;
grant select (id, product_id, display_name, rating, body, locale, status, is_featured, created_at) on public.reviews to anon, authenticated;
grant select on public.site_settings to anon, authenticated;

create policy "public reads live products" on public.products for select to anon, authenticated using (is_active);
create policy "public reads live variants" on public.product_variants for select to anon, authenticated
  using (is_active and exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "public reads images" on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "public reads tag types" on public.tag_types for select to anon, authenticated using (is_active);
create policy "public reads reasons" on public.contact_reasons for select to anon, authenticated using (is_active);
create policy "public reads type reasons" on public.tag_type_reasons for select to anon, authenticated using (true);
create policy "public reads contents" on public.variant_contents for select to anon, authenticated
  using (exists (select 1 from public.product_variants v where v.id = variant_id));
create policy "public reads zones" on public.shipping_zones for select to anon, authenticated using (is_active);
create policy "public reads faqs" on public.faqs for select to anon, authenticated using (is_active);
create policy "public reads sections" on public.page_sections for select to anon, authenticated using (is_visible);
create policy "public reads posts" on public.blog_posts for select to anon, authenticated using (status = 'published' and published_at <= now());
create policy "public reads approved reviews" on public.reviews for select to anon, authenticated using (status = 'approved');
create policy "public reads public settings" on public.site_settings for select to anon, authenticated using (is_public);

-- Owners read their own rows. Writes go through the server.
grant select on public.profiles, public.addresses, public.consents, public.data_requests, public.orders, public.order_items,
  public.order_events, public.shipments, public.invoices, public.assets, public.tag_settings, public.emergency_contacts,
  public.reminders, public.sale_listings, public.contact_messages, public.notifications, public.staff_members to authenticated;
-- Column grants: the owner never receives pin_hash, tokens or the scanner's phone.
grant select (id, code, type, form, status, is_etag, asset_id, owner_id, scan_count, last_scanned_at, activated_at, created_at) on public.tags to authenticated;
grant select (id, tag_id, city, country, device, created_at) on public.scan_events to authenticated;
grant select (id, tag_id, owner_id, reason, status, delivered_at, acknowledged_at, expires_at, created_at) on public.contact_sessions to authenticated;
grant select (id, tag_id, from_user_id, to_phone, status, expires_at, created_at) on public.tag_transfers to authenticated;

create policy "own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own staff row" on public.staff_members for select to authenticated using (user_id = (select auth.uid()));
create policy "own addresses" on public.addresses for select to authenticated using (user_id = (select auth.uid()));
create policy "own consents" on public.consents for select to authenticated using (user_id = (select auth.uid()));
create policy "own data requests" on public.data_requests for select to authenticated using (user_id = (select auth.uid()));
create policy "own orders" on public.orders for select to authenticated using (user_id = (select auth.uid()));
create policy "own order items" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
create policy "own order events" on public.order_events for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
create policy "own shipments" on public.shipments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
create policy "own invoices" on public.invoices for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
create policy "own assets" on public.assets for select to authenticated using (owner_id = (select auth.uid()));
create policy "own tags" on public.tags for select to authenticated using (owner_id = (select auth.uid()));
create policy "own tag settings" on public.tag_settings for select to authenticated
  using (exists (select 1 from public.tags t where t.id = tag_id and t.owner_id = (select auth.uid())));
create policy "own contacts" on public.emergency_contacts for select to authenticated using (owner_id = (select auth.uid()));
create policy "own reminders" on public.reminders for select to authenticated using (owner_id = (select auth.uid()));
create policy "own listings" on public.sale_listings for select to authenticated using (owner_id = (select auth.uid()));
create policy "own transfers" on public.tag_transfers for select to authenticated using (from_user_id = (select auth.uid()));
create policy "own scans" on public.scan_events for select to authenticated
  using (exists (select 1 from public.tags t where t.id = tag_id and t.owner_id = (select auth.uid())));
create policy "own sessions" on public.contact_sessions for select to authenticated using (owner_id = (select auth.uid()));
create policy "own messages" on public.contact_messages for select to authenticated
  using (exists (select 1 from public.contact_sessions s where s.id = session_id and s.owner_id = (select auth.uid())));
create policy "own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
-- Admin screens use the server with service_role after a role check, so no
-- staff read policies exist. A stolen staff browser token alone reads nothing.

-- ---------------------------------------------------------------------
-- 12. STORAGE BUCKETS
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-images',   'product-images',   true,   5242880, array['image/webp','image/avif','image/jpeg','image/png']),
  ('site-media',       'site-media',       true,  15728640, array['image/webp','image/avif','image/jpeg','image/png','video/mp4','video/webm']),
  ('blog-media',       'blog-media',       true,   5242880, array['image/webp','image/avif','image/jpeg','image/png']),
  ('listing-media',    'listing-media',    true,   5242880, array['image/webp','image/jpeg']),
  ('print-files',      'print-files',      false, 104857600, array['application/pdf','text/csv','application/zip']),
  ('invoices',         'invoices',         false,  5242880, array['application/pdf','application/xml']),
  ('shipping-labels',  'shipping-labels',  false,  5242880, array['application/pdf']),
  ('scan-attachments', 'scan-attachments', false,  5242880, array['image/webp','image/jpeg']),
  ('data-exports',     'data-exports',     false, 52428800, array['application/json','application/zip'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Public buckets are readable by URL. No policies are created on
-- storage.objects, so every upload and every private read must go through
-- the server, which checks the role and returns a short signed URL.

-- ---------------------------------------------------------------------
-- 13. STARTER DATA (everything here can be edited in the admin)
-- ---------------------------------------------------------------------
insert into public.tag_types (key, name, scan_title, icon, fields, public_fields, is_vehicle, sort_order) values
  ('car',        '{"en":"Car","ar":"سيارة"}',               '{"en":"Contact the car owner","ar":"تواصل مع مالك السيارة"}',        'car',      '{nickname,make,model,colour,plate}', '{make,model,colour,plate}', true, 1),
  ('motorcycle', '{"en":"Motorbike","ar":"دراجة نارية"}',   '{"en":"Contact the bike owner","ar":"تواصل مع مالك الدراجة"}',       'bike',     '{nickname,make,model,colour,plate}', '{make,model,colour,plate}', true, 2),
  ('home',       '{"en":"Home and door","ar":"المنزل والباب"}', '{"en":"Contact the resident","ar":"تواصل مع صاحب المنزل"}',      'door',     '{nickname,details}', '{}', false, 3),
  ('item',       '{"en":"Bag, keys or item","ar":"حقيبة أو مفاتيح أو غرض"}', '{"en":"Found this item?","ar":"وجدت هذا الغرض؟"}',     'key',      '{nickname,colour,details}', '{nickname,colour}', false, 4),
  ('pet',        '{"en":"Pet","ar":"حيوان أليف"}',           '{"en":"Found this pet?","ar":"وجدت هذا الحيوان؟"}',                  'paw',      '{nickname,colour,details}', '{nickname,colour,details}', false, 5);

insert into public.contact_reasons (key, label, message, icon, is_emergency, is_urgent) values
  ('blocking',    '{"en":"Blocking my car","ar":"السيارة تسد الطريق"}',    '{"en":"Your vehicle is blocking someone. Please move it.","ar":"مركبتك تعيق شخصًا آخر. يرجى تحريكها."}', 'ban', false, true),
  ('lights_on',   '{"en":"Lights left on","ar":"الأنوار مضاءة"}',          '{"en":"Your lights are on.","ar":"أنوار مركبتك مضاءة."}', 'lightbulb', false, false),
  ('window_open', '{"en":"Window open","ar":"النافذة مفتوحة"}',            '{"en":"A window is open on your vehicle.","ar":"نافذة مركبتك مفتوحة."}', 'window', false, false),
  ('door_open',   '{"en":"Door or boot open","ar":"الباب أو الصندوق مفتوح"}', '{"en":"A door or the boot is open.","ar":"أحد أبواب مركبتك أو الصندوق مفتوح."}', 'door-open', false, true),
  ('tyre',        '{"en":"Flat tyre","ar":"إطار فارغ"}',                   '{"en":"One of your tyres looks flat.","ar":"يبدو أن أحد إطارات مركبتك فارغ."}', 'tyre', false, false),
  ('leak',        '{"en":"Fuel or oil leak","ar":"تسرب وقود أو زيت"}',     '{"en":"Something is leaking from your vehicle. Please check it now.","ar":"يوجد تسرب من مركبتك. يرجى التحقق فورًا."}', 'droplet', false, true),
  ('damage',      '{"en":"Car was hit","ar":"تعرضت لصدمة"}',               '{"en":"Your vehicle was hit or scratched.","ar":"تعرضت مركبتك لصدمة أو خدش."}', 'alert', false, true),
  ('towing',      '{"en":"About to be towed","ar":"على وشك السحب"}',       '{"en":"Your vehicle may be towed. Please come now.","ar":"قد يتم سحب مركبتك. يرجى الحضور الآن."}', 'truck', false, true),
  ('delivery',    '{"en":"Delivery at the door","ar":"توصيل عند الباب"}',  '{"en":"A delivery is at your door.","ar":"يوجد توصيل عند بابك."}', 'package', false, true),
  ('visitor',     '{"en":"I am a visitor","ar":"أنا زائر"}',               '{"en":"A visitor is at your door.","ar":"يوجد زائر عند بابك."}', 'user', false, true),
  ('found',       '{"en":"I found this","ar":"وجدت هذا"}',                 '{"en":"Someone found your item.","ar":"عثر شخص على غرضك."}', 'search', false, true),
  ('other',       '{"en":"Something else","ar":"سبب آخر"}',                '{"en":"Someone sent you a message.","ar":"أرسل لك شخص رسالة."}', 'message', false, false),
  ('emergency',   '{"en":"Emergency","ar":"طوارئ"}',                       '{"en":"EMERGENCY reported at your tag.","ar":"تم الإبلاغ عن حالة طارئة عند ملصقك."}', 'siren', true, true);

insert into public.tag_type_reasons (tag_type, reason, sort_order)
select v.t, r.reason, r.ord from (values
  ('car',        array['blocking','lights_on','window_open','door_open','tyre','leak','damage','towing','other']),
  ('motorcycle', array['blocking','lights_on','tyre','leak','damage','towing','other']),
  ('home',       array['delivery','visitor','door_open','leak','other']),
  ('item',       array['found','other']),
  ('pet',        array['found','other'])) v(t, reasons)
cross join lateral unnest(v.reasons) with ordinality r(reason, ord);
-- For a home, "door open" and "leak" read better with their own words.
insert into public.contact_reasons (key, label, message, icon, is_urgent) values
  ('home_open', '{"en":"Door left open","ar":"الباب مفتوح"}', '{"en":"Your door looks open.","ar":"يبدو أن بابك مفتوح."}', 'door-open', true),
  ('home_leak', '{"en":"Water leak","ar":"تسرب ماء"}',         '{"en":"There may be a water leak at your home.","ar":"قد يوجد تسرب ماء في منزلك."}', 'droplet', true);
update public.tag_type_reasons set reason = 'home_open' where tag_type = 'home' and reason = 'door_open';
update public.tag_type_reasons set reason = 'home_leak' where tag_type = 'home' and reason = 'leak';

insert into public.site_settings (key, value, is_public) values
  ('brand',            '{"name":"SAYARA Code","cr_number":null,"vat_number":null,"business_center_url":null}', true),
  ('vat_percent',      '15', true),
  ('default_locale',   '"ar"', true),
  ('support',          '{"phone":null,"whatsapp":null,"email":null,"hours":null}', true),
  ('social',           '{"x":null,"instagram":null,"tiktok":null,"snapchat":null}', true),
  -- Online payment is off until a gateway is chosen. Only cash on delivery works.
  ('payment_methods',  '{"cod":true,"mada":false,"card":false,"apple_pay":false,"stc_pay":false,"tabby":false,"tamara":false}', true),
  ('features',         '{"calls":false,"medical":false,"sale_listings":true}', true),
  ('retention_days',   '{"scan_events":90,"contact_sessions":90,"attachments":30,"emergency_alerts":180,"print_files":30}', false);

-- Prices are PLACEHOLDERS until the client confirms them. 49 and 69 come from the mockup.
insert into public.products (slug, kind, category, name, summary, badge, is_active, sort_order) values
  ('car-tag',       'single','car',  '{"en":"Car windscreen tag","ar":"ملصق زجاج السيارة"}', '{"en":"People can reach you about your car","ar":"ليتمكن الناس من التواصل بشأن سيارتك"}', '{"en":"Best seller","ar":"الأكثر طلبًا"}', true, 1),
  ('motorbike-tag', 'single','bike', '{"en":"Motorbike and helmet tag","ar":"ملصق الدراجة والخوذة"}', '{"en":"Small and weatherproof","ar":"صغير ومقاوم للعوامل الجوية"}', null, true, 2),
  ('keyring-tag',   'single','items','{"en":"Keyring tag","ar":"ميدالية مفاتيح"}', '{"en":"Get lost keys back","ar":"لاستعادة مفاتيحك المفقودة"}', null, true, 3),
  ('luggage-tag',   'single','items','{"en":"Luggage tag","ar":"بطاقة أمتعة"}', '{"en":"For bags and suitcases","ar":"للحقائب وحقائب السفر"}', null, true, 4),
  ('item-sticker',  'single','items','{"en":"Small item stickers","ar":"ملصقات صغيرة للأغراض"}', '{"en":"For phones, laptops and bottles","ar":"للهواتف والحواسيب والقوارير"}', null, true, 5),
  ('door-tag',      'single','home', '{"en":"Smart door tag","ar":"ملصق الباب الذكي"}', '{"en":"Visitors and couriers reach you by scan","ar":"يتواصل معك الزوار والمندوبون بالمسح"}', null, true, 6),
  ('pet-tag',       'single','pets', '{"en":"Pet tag","ar":"بطاقة الحيوان الأليف"}', '{"en":"Help your pet get home","ar":"ساعد حيوانك على العودة"}', null, true, 7),
  ('starter-pack',  'bundle','packs','{"en":"Starter pack","ar":"باقة البداية"}', '{"en":"Car, keys and a bag","ar":"السيارة والمفاتيح والحقيبة"}', null, true, 8),
  ('family-pack',   'bundle','packs','{"en":"Family pack","ar":"باقة العائلة"}', '{"en":"Two cars, keys and luggage","ar":"سيارتان ومفاتيح وأمتعة"}', '{"en":"Best value","ar":"أفضل قيمة"}', true, 9),
  ('home-pack',     'bundle','packs','{"en":"Home pack","ar":"باقة المنزل"}', '{"en":"Door, keys and daily items","ar":"الباب والمفاتيح والأغراض اليومية"}', null, true, 10),
  ('travel-pack',   'bundle','packs','{"en":"Travel pack","ar":"باقة السفر"}', '{"en":"Suitcases, backpack and devices","ar":"الحقائب والأجهزة"}', null, true, 11);

with starter (slug, sku, name, price, ord, contents) as (values
  ('car-tag','CAR-1','{"en":"Single","ar":"قطعة واحدة"}',4900,1,'[["car","windscreen",1]]'),
  ('car-tag','CAR-2','{"en":"Pack of 2","ar":"قطعتان"}',6900,2,'[["car","windscreen",2]]'),
  ('motorbike-tag','BIKE-1','{"en":"Single","ar":"قطعة واحدة"}',4900,1,'[["motorcycle","sticker",1]]'),
  ('keyring-tag','KEY-1','{"en":"Single","ar":"قطعة واحدة"}',4900,1,'[["item","keyring",1]]'),
  ('luggage-tag','LUG-1','{"en":"Single","ar":"قطعة واحدة"}',4900,1,'[["item","luggage",1]]'),
  ('item-sticker','ITEM-3','{"en":"Sheet of 3","ar":"ورقة من 3"}',4900,1,'[["item","sticker",3]]'),
  ('door-tag','DOOR-1','{"en":"Single","ar":"قطعة واحدة"}',5900,1,'[["home","door",1]]'),
  ('pet-tag','PET-1','{"en":"Single","ar":"قطعة واحدة"}',4900,1,'[["pet","pet",1]]'),
  ('starter-pack','PACK-START','{"en":"3 tags","ar":"3 ملصقات"}',11900,1,'[["car","windscreen",1],["item","keyring",1],["item","luggage",1]]'),
  ('family-pack','PACK-FAMILY','{"en":"6 tags","ar":"6 ملصقات"}',19900,1,'[["car","windscreen",2],["item","keyring",2],["item","luggage",2]]'),
  ('home-pack','PACK-HOME','{"en":"5 tags","ar":"5 ملصقات"}',12900,1,'[["home","door",1],["item","keyring",1],["item","sticker",3]]'),
  ('travel-pack','PACK-TRAVEL','{"en":"5 tags","ar":"5 ملصقات"}',12900,1,'[["item","luggage",2],["item","sticker",3]]')
), added as (
  insert into public.product_variants (product_id, sku, name, price_halalas, stock_qty, sort_order)
  select p.id, v.sku, v.name::jsonb, v.price, 500, v.ord from starter v join public.products p on p.slug = v.slug
  returning id, sku
)
insert into public.variant_contents (variant_id, tag_type, form, qty)
select added.id, c ->> 0, c ->> 1, (c ->> 2)::int
from starter v join added on added.sku = v.sku
cross join lateral jsonb_array_elements(v.contents::jsonb) c;

insert into public.shipping_zones (name, cities, fee_halalas, free_over_halalas, cod_fee_halalas, eta_days_min, eta_days_max) values
  ('{"en":"Riyadh, Jeddah, Dammam","ar":"الرياض وجدة والدمام"}', array['riyadh','jeddah','dammam'], 1500, 15000, 1000, 1, 2),
  ('{"en":"Rest of the Kingdom","ar":"بقية مدن المملكة"}', '{}', 2500, 20000, 1000, 2, 5);

insert into public.page_sections (page, key, sort_order) values
  ('home','hero',1),('home','trust_bar',2),('home','how_it_works',3),('home','live_demo',4),('home','situations',5),
  ('home','privacy',6),('home','products',7),('home','packs',8),('home','dashboard_preview',9),('home','reviews',10),
  ('home','bulk',11),('home','faq',12),('home','final_cta',13);

commit;

select (select count(*) from pg_tables where schemaname = 'public') as tables_created,
       (select count(*) from public.products) as products, 'SAYARA database is ready' as status;
-- Next: Claude Code connects with the keys from Project Settings > API Keys.
