-- Gardrop — Neon Postgres şeması. Idempotent: tekrar çalıştırmak güvenlidir.
-- Uygulama içinden /admin → "Veritabanını kur" ile ya da Neon SQL Editor'da çalıştırılır.
-- Veritabanına sadece Next.js sunucusu bağlanır (DATABASE_URL); istemci hiç dokunmaz.

create extension if not exists pgcrypto;

-- Kişiler. Şifre yok: her kişinin rastgele bir gizli anahtarı var, sadece hash'i saklanır.
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  key_hash text unique not null,            -- sha256(kişisel anahtar)
  gender text not null default 'erkek',     -- kadin | erkek (tema ve varsayılan gardroplar)
  created_at timestamptz default now(),
  last_seen_at timestamptz
);

alter table users add column if not exists gender text not null default 'erkek';
alter table users add column if not exists invite_code text;   -- hangi davetle geldi (opsiyonel)

-- Davetler: yönetici /admin'den üretir, bağlantıyı kişiye verir. Kod bitince/kota dolunca geçersiz.
create table if not exists invites (
  code text primary key,                    -- URL-güvenli kısa kod
  label text not null default '',           -- "Ayşe için", "Aile"...
  max_uses int not null default 1,          -- 0 = sınırsız
  used_count int not null default 0,
  created_at timestamptz default now(),
  last_used_at timestamptz
);

-- Bir kişinin gardropları: "Gardrop", "Ayakkabılık", "Çekmece"...
create table if not exists wardrobes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  name text not null,
  icon text,                                -- kısa simge/emoji (opsiyonel)
  color text not null default 'tas',        -- WARDROBE_COLORS (lib/constants.ts)
  sort_order int not null default 0,
  created_at timestamptz default now()
);
alter table wardrobes add column if not exists color text not null default 'tas';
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
  photo_path text not null,                 -- Blob yolu: items/<user_id>/<id>.webp
  thumb_path text not null,                 -- Blob yolu: items/<user_id>/<id>_t.webp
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
  photo_path text,                          -- fit check fotoğrafı: fits/<user_id>/<id>.webp, opsiyonel
  thumb_path text,
  created_at timestamptz default now()
);
create index if not exists wears_user_date_idx on wears(user_id, worn_on desc);

-- Kullanıcı geri bildirimi (istek, hata, öneri). Yönetici panelinde listelenir.
create table if not exists feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  kind text not null default 'istek',       -- istek | hata | oneri
  message text not null,
  status text not null default 'yeni',      -- yeni | okundu | cozuldu
  created_at timestamptz default now()
);
create index if not exists feedback_user_idx on feedback(user_id, created_at desc);

-- Gizli sohbet: yöneticinin eşleştirdiği iki kişi. Mesajları yalnızca ikisi görür.
create table if not exists chats (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references users on delete cascade,
  user_b uuid not null references users on delete cascade,
  wardrobe_a uuid references wardrobes on delete set null,   -- A'nın gizli çekmecesi
  wardrobe_b uuid references wardrobes on delete set null,
  created_at timestamptz default now(),
  unique (user_a, user_b)
);
create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references chats on delete cascade,
  sender_id uuid not null references users on delete cascade,
  body text,
  photo_path text,                          -- chat/<chat_id>/<id>.webp
  thumb_path text,
  created_at timestamptz default now()
);
create index if not exists chat_messages_idx on chat_messages(chat_id, created_at);
create table if not exists chat_reads (
  chat_id uuid references chats on delete cascade,
  user_id uuid references users on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);
