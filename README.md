# Gardrop

Telefondan kullanılan kişisel gardrop uygulaması: parçaları fotoğrafla kaydet, kombin öner ve kaydet,
giydiğin kombini günün fit check fotoğrafıyla günlüğe yaz, "ne alırsam kaç kombin açılır" hesapla.

Birden fazla kişi kullanabilir. Şifre yok: herkes adını yazar, kendi gardroplarını (dolap, ayakkabılık,
çekmece…) kurar ve yalnızca kendi verisini görür.

## Mimari

- Next.js (App Router) + TypeScript + Tailwind, Vercel'de çalışır. PWA olarak ana ekrana eklenir.
- Supabase: Postgres (tablolar) + Storage (`items`, `fits` adlı iki **private** bucket).
- İstemci Supabase'e hiç dokunmaz. Tüm okuma/yazma Next.js sunucusunda, `SUPABASE_SERVICE_ROLE_KEY` ile yapılır.
  Tablolarda RLS açık ve `anon` rolünün hiçbir izni yok; görseller kısa ömürlü signed URL ile gösterilir.
- AI etiketleme: sunucuda Anthropic API, görsel girdi destekleyen Haiku sınıfı model (`claude-haiku-5-5`).
- Arka plan silme tarayıcıda (`@imgly/background-removal`); başarısız olursa fotoğraf olduğu gibi kaydedilir.

### Erişim modeli

| Anahtar | Nerede | Ne yapar |
|---|---|---|
| `APP_KEY` | Vercel env | Yönetici. `/?k=<APP_KEY>` ile açınca yönetici çerezi yazılır; `/admin` açılır. |
| `INVITE_KEY` | Vercel env | Davet. `/?davet=<INVITE_KEY>` ile açan kişi sadece adını yazıp gardrobunu kurar. |
| Kişisel anahtar | Kişi başına, rastgele | Giriş yapınca cihaza `httpOnly` çerez olarak yazılır. Veritabanında sadece SHA-256 hash'i durur. Ayarlar'daki kişisel bağlantı (`/?u=<anahtar>`) başka cihazda açılınca doğrudan girer. |

Kişi verisi `user_id` ile ayrılır; her sorgu oturumdaki kişinin id'siyle filtrelenir. Storage yolları `<user_id>/<dosya>` biçimindedir.

## Kurulum

### 1. Supabase projesi

1. https://supabase.com/dashboard → **New project**. Bölge: Avrupa (örn. `eu-central-1`). Veritabanı şifresini kaydet (uygulama kullanmaz, ama lazım olur).
2. **SQL Editor** → `supabase/schema.sql` dosyasının içeriğini yapıştır → **Run**. Tabloları, RLS'i ve iki private bucket'ı oluşturur.
3. **Project Settings → API**: `Project URL` ve `service_role` anahtarını not al. `service_role` anahtarı sadece sunucuda kullanılır; asla istemciye veya depoya koyma.

### 2. Anthropic API anahtarı

https://platform.claude.com → API Keys → yeni anahtar. `ANTHROPIC_API_KEY`.

### 3. Yerelde çalıştırma

```bash
cp .env.example .env.local
# .env.local içini doldur
npm install
npm run dev
```

http://localhost:3000/?k=<APP_KEY> adresini aç: yönetici + davet çerezi yazılır, giriş ekranında adını yaz.

### 4. Vercel'e deploy

1. https://vercel.com/new → bu GitHub deposunu içe aktar. Framework: Next.js (otomatik).
2. **Environment Variables**: `APP_KEY`, `INVITE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`.
   Anahtarları üretmek için: `openssl rand -base64 32`
3. **Deploy**. Adres: `https://<proje>.vercel.app`.

### 5. Telefona ekleme

- Telefonda `https://<proje>.vercel.app/?k=<APP_KEY>` (sen) veya `/?davet=<INVITE_KEY>` (başkası) adresini aç, adını yaz.
- iPhone: Safari → Paylaş → **Ana Ekrana Ekle**. Android: Chrome → ⋮ → **Ana ekrana ekle** / **Uygulamayı yükle**.
- Ana ekrandaki simge tam ekran açılır; çerez cihazda ~13 ay kalır.
- Başka cihaz: Ayarlar → Kişisel bağlantı → kopyala, yeni cihazda aç.

### 6. Yönetici

- `/admin`: kişiler, parça/giyim sayıları, kişi silme (verisi ve fotoğraflarıyla), Supabase paneline kısayollar.
- Ham veri: Supabase Dashboard → **Table Editor** (tablolar), **Storage** (fotoğraflar), **SQL Editor**.
- Loglar ve env: Vercel Dashboard → proje → **Logs** / **Settings → Environment Variables**.

## Geliştirme

```bash
npm run dev        # geliştirme sunucusu
npm run typecheck  # tsc
npm run lint       # eslint
npm test           # vitest (kombin motoru, alışveriş hesabı, sabitler)
npm run icons      # PWA ikonlarını yeniden üret
```

## Yol haritası

1. ✅ İskelet, erişim, şema, Storage, PWA, gardrop yönetimi, yönetici paneli
2. Gardrop: parça ekleme (arka plan silme + AI etiket + onay kartı), liste, detay
3. Kombin motoru + testler, Öner, elle oluştur, kayıtlı kombinler
4. Günlük: "bugün giydim", fit check fotoğrafı, akış ve takvim
5. Alışveriş motoru + ekran, atıl parçalar
6. Özet ekranı, son rötuşlar
