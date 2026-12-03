-- Gardrop — Supabase şeması
-- Supabase Dashboard → SQL Editor'da bir kez çalıştır.
-- İstemci Supabase'e doğrudan erişmez; tüm okuma/yazma Next.js sunucusu üzerinden
-- service_role anahtarıyla yapılır. Bu yüzden RLS açık, anon/authenticated rollerine izin yok.

create extension if not exists pgcrypto;

-- Kişiler. Şifre yok: her kişinin rastgele bir gizli anahtarı var, sadece hash'i saklanır.
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  key_hash text unique not null,            -- sha256(kişisel anahtar)
  created_at timestamptz default now(),
  last_seen_at timestamptz
);

-- Bir kişinin gardropları: "Gardrop", "Ayakkabılık", "Çekmece"...
create table if not exists wardrobes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  name text not null,
  icon text,                                -- emoji
  sort_order int not null default 0,
  created_at timestamptz default now()
);
create index if not exists wardrobes_user_idx on wardrobes(user_id, sort_order);

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  wardrobe_id uuid not null references wardrobes on delete restrict,
  name text,                                -- "Lacivert chino"
  slot text not null,                       -- ust | alt | dis | ayakkabi | aksesuar | tek_parca | ic_giyim | corap | ev_giyim
  category text not null,                   -- tisort, gomlek, kazak, chino, kot, mont, sneaker, boxer, corap, pijama...
  color_main text not null,                 -- sabit palet (lib/constants.ts)
  color_secondary text,
  pattern text not null default 'duz',      -- duz | cizgili | kareli | desenli
  formality int not null default 2,         -- 1 spor/ev, 2 gunluk, 3 smart casual, 4 resmi
  seasons text[] not null default '{ilkbahar,yaz,sonbahar,kis}',
  warmth int not null default 2,            -- 1 ince, 2 orta, 3 kalin
  brand text,
  price numeric,
  bought_on date,
  photo_path text not null,
  thumb_path text not null,
  status text not null default 'aktif',     -- aktif | arsiv | wishlist
  -- ileride avatar / sanal giydirme için ayrılmış alan (arayüzde kullanılmıyor)
  avatar_meta jsonb,
  created_at timestamptz default now()
);
create index if not exists items_user_idx on items(user_id, status);
create index if not exists items_wardrobe_idx on items(wardrobe_id);

create table if not exists outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  name text,
  signature text not null,                  -- sıralı item id'lerinin hash'i
  favorite boolean not null default false,
  created_at timestamptz default now(),
  unique (user_id, signature)               -- aynı kişi aynı kombini iki kez kaydetmesin
);

create table if not exists outfit_items (
  outfit_id uuid references outfits on delete cascade,
  item_id uuid references items on delete cascade,
  primary key (outfit_id, item_id)
);

create table if not exists wears (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  outfit_id uuid references outfits on delete cascade,
  worn_on date not null,
  occasion text,                            -- ofis | gunluk | spor | disari | ozel
  rating int check (rating between 1 and 5),
  note text,
  photo_path text,                          -- fit check fotoğrafı (fits bucket), opsiyonel
  thumb_path text,
  created_at timestamptz default now()
);
create index if not exists wears_user_date_idx on wears(user_id, worn_on desc);

-- RLS: açık, politika yok → anon/authenticated hiçbir satırı göremez. service_role RLS'i atlar.
alter table users enable row level security;
alter table wardrobes enable row level security;
alter table items enable row level security;
alter table outfits enable row level security;
alter table outfit_items enable row level security;
alter table wears enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- Storage: iki private bucket. Dosya yolları "<user_id>/<dosya>" biçiminde.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('items', 'items', false, 10485760, array['image/webp','image/jpeg','image/png']),
  ('fits',  'fits',  false, 10485760, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public = false;
