# Gardrop

Telefondan kullanılan kişisel gardrop uygulaması: parçaları fotoğrafla kaydet, kombin öner ve kaydet,
giydiğin kombini günün fit check fotoğrafıyla günlüğe yaz, "ne alırsam kaç kombin açılır" hesapla.

Birden fazla kişi kullanabilir. Şifre yok: herkes adını yazar, kendi gardroplarını (dolap, ayakkabılık,
çekmece…) kurar ve yalnızca kendi verisini görür.

## Mimari

- Next.js (App Router) + TypeScript + Tailwind, Vercel'de çalışır. PWA olarak ana ekrana eklenir.
- Neon Postgres (tablolar) + Vercel Blob (fotoğraflar, **private** erişim). İkisi de Vercel panosundan yönetilir.
- İstemci veritabanına ve Blob'a hiç dokunmaz. Tüm okuma/yazma Next.js sunucusunda yapılır; fotoğraflar
  `/api/foto/<yol>` üzerinden, oturum doğrulandıktan sonra akıtılır.
- AI etiketleme: sunucuda Anthropic API, görsel girdi destekleyen Haiku sınıfı model (`claude-haiku-5-5`).
- Arka plan silme tarayıcıda (`@imgly/background-removal`); başarısız olursa fotoğraf olduğu gibi kaydedilir.

### Erişim modeli

| Anahtar | Nerede | Ne yapar |
|---|---|---|
| `APP_KEY` | Vercel env | Yönetici. `/?k=<APP_KEY>` ile açınca yönetici çerezi yazılır; `/admin` açılır. |
| `INVITE_KEY` | Vercel env | Ana davet anahtarı. `/?davet=<INVITE_KEY>` ile açan kişi sadece adını yazıp gardrobunu kurar. |
| Davet kodu | `/admin` → Davetler | Kişi başı bağlantı (`/?davet=<kod>`), kullanım hakkı sayılır; dolunca kapanır. Normal kullanım bu. |
| Kişisel anahtar | Kişi başına, rastgele | Giriş yapınca cihaza `httpOnly` çerez olarak yazılır. Veritabanında sadece SHA-256 hash'i durur. Ayarlar'daki kişisel bağlantı (`/?u=<anahtar>`) başka cihazda açılınca doğrudan girer. |

Kişi verisi `user_id` ile ayrılır; her sorgu oturumdaki kişinin id'siyle filtrelenir. Blob yolları `<bucket>/<user_id>/<dosya>` biçimindedir ve fotoğraf route'u yalnızca sahibine verir.

## Kurulum

### 1. Vercel projesi, Neon ve Blob

1. https://vercel.com/new → bu GitHub deposunu içe aktar. Framework: Next.js (otomatik).
2. Proje → **Storage** sekmesi → **Create Database** → **Neon** (ücretsiz plan) → bölge Frankfurt. `DATABASE_URL` otomatik eklenir.
3. Aynı sekmede **Create** → **Blob** → erişim **Private**. `BLOB_READ_WRITE_TOKEN` otomatik eklenir.
4. **Settings → Environment Variables**: `APP_KEY`, `INVITE_KEY`, `ANTHROPIC_API_KEY`. Anahtar üretmek için: `openssl rand -base64 32`
5. **Deployments** → yeniden deploy et (env değişiklikleri yeni deploy ister).
6. `https://<proje>.vercel.app/?k=<APP_KEY>` → `/admin` → **Veritabanını kur**. Tablolar `db/schema.sql` dosyasından oluşur.

### 2. Anthropic API anahtarı

https://platform.claude.com → API Keys → yeni anahtar. `ANTHROPIC_API_KEY`.

### 3. Yerelde çalıştırma

```bash
cp .env.example .env.local
# .env.local içini doldur (DATABASE_URL ve BLOB_READ_WRITE_TOKEN değerlerini Vercel → Storage'dan kopyala)
npm install
npm run dev
```

http://localhost:3000/?k=<APP_KEY> adresini aç: yönetici + davet çerezi yazılır, giriş ekranında adını yaz.

### 4. Telefona ekleme

- Telefonda `https://<proje>.vercel.app/?k=<APP_KEY>` (sen) veya `/?davet=<INVITE_KEY>` (başkası) adresini aç, adını yaz.
- iPhone: Safari → Paylaş → **Ana Ekrana Ekle**. Android: Chrome → ⋮ → **Ana ekrana ekle** / **Uygulamayı yükle**.
- Ana ekrandaki simge tam ekran açılır; çerez cihazda ~13 ay kalır.
- Başka cihaz: Ayarlar → Kişisel bağlantı → kopyala, yeni cihazda aç.

### 5. Yönetici

- `/admin`: kurulum durumu, tabloları kurma, kişiler, parça/giyim sayıları, kişi silme (verisi ve fotoğraflarıyla).
- Ham veri: Vercel → proje → **Storage** → Neon (SQL editörü, tablolar) ve Blob (fotoğraflar).
- Loglar ve env: Vercel → proje → **Logs** / **Settings → Environment Variables**.

## Geliştirme

```bash
npm run dev        # geliştirme sunucusu
npm run typecheck  # tsc
npm run lint       # eslint
npm test           # vitest (kombin motoru, alışveriş hesabı, sabitler)
npm run icons      # PWA ikonlarını yeniden üret
```

## Ekranlar

| Sekme | Ne yapar |
|---|---|
| **Gardrop** | Gardroplar (dolap, ayakkabılık, çekmece…) ve parçalar. Parça ekle: kamera/galeri, cihazda küçültme (1200 px + 300 px), isteğe bağlı arka plan silme (telefonda), AI etiketleme (ad, tür, renk, desen, resmiyet, mevsim). Parça detayı: etiket düzenleme, giyim sayısı, giyim başı maliyet, kombinler, arşiv/sil. |
| **Kombin** | Ortam (günlük, iş, kafe, akşam yemeği, şık, parti, spor) + mevsim seç → 5 öneri. Kaydet, ad ver, favori, "Bugün giydim". Motor `lib/outfit/engine.ts`; kurallar `RULES` tablosunda. |
| **Günlük** | Ne giydiğini tarihe göre kaydet: kombin, ortam, puan, not ve fit check fotoğrafı. Ay ay gezilir. Giyim sayıları buradan beslenir. |
| **Alışveriş** | "Ne alsam?": ortam + mevsim için en çok kombin açacak 5 alım. "Bu parçayı alsam?": tür, renk, resmiyet, kalınlık, fiyat gir → ortam başına açılan kombin ve giyim başı tahmini. Hesap `lib/outfit/shopping.ts`. |
| **Özet** | Parça/kombin/giyim sayıları, türe ve renge dağılım, en çok giyilenler, giyim başı en pahalılar, hiç ya da 90 gündür giyilmeyenler. |

## Yol haritası

1. ✅ İskelet, erişim, şema (Neon), fotoğraf deposu (Blob), PWA, gardrop yönetimi, yönetici paneli, davetler
2. ✅ Parça ekleme (arka plan silme + AI etiket), liste/arama, detay, arşiv
3. ✅ Kombin motoru + testler, ortam/mevsim seçimli öneri, kayıtlı kombinler
4. ✅ Günlük: fit check fotoğrafı, tarih, ortam, puan, not; aylık görünüm
5. ✅ Alışveriş hesabı + ekran
6. ✅ Özet ekranı

Sırada (istek üzerine): gerçek gardrop görünümü (askıda/rafta gruplanmış parçalar), elle kombin oluşturma, avatar (şemada `items.avatar_meta` ayrıldı).
