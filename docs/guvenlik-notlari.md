# Gardrop — güvenlik ve erişim notları

Bu notlar uygulamanın içinde gösterilmez; yöneticinin bilmesi için burada.

## Anahtarlar

| Anahtar | Ne işe yarar | Nerede | Sızarsa |
|---|---|---|---|
| `APP_KEY` | Yönetici girişi. `/?k=<APP_KEY>` açılınca cihaza 13 aylık yönetici çerezi yazılır; `/admin` açılır. | Vercel env (şifreli) | Vercel'de değeri değiştir, yeni deploy al. Eski yönetici çerezleri anında geçersiz olur. |
| `INVITE_KEY` | Yeni kişi kaydı. `/?davet=<INVITE_KEY>` ile açan kişi adını yazıp hesap açar. Anahtarsız kayıt yok. | Vercel env (şifreli) | Vercel'de değiştir. Mevcut kişiler etkilenmez. |
| Kişisel anahtar | Kişi başına rastgele 32 bayt. Kayıtta üretilir, cihaza `httpOnly` çerez olarak yazılır. Veritabanında yalnızca SHA-256 hash'i durur. Ayarlar'daki kişisel bağlantı (`/?u=<anahtar>`) bu anahtarı taşır. | Çerez + Ayarlar sayfası | Bağlantıyı alan herkes o kişinin gardrobunu görür. Ayarlar → Kişisel bağlantı → **Yenile**: eski bağlantı anında geçersiz olur, diğer cihazlarda yeniden giriş gerekir. |
| `ANTHROPIC_API_KEY` | AI etiketleme. Sadece sunucuda. | Vercel env | platform.claude.com'da iptal et, yenisini gir. |
| `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN` | Neon ve Blob bağlantıları. Vercel entegrasyonu üretir. | Vercel env | Vercel → Storage'dan yeniden üret. |

## Veri ayrımı

- Her sorgu oturumdaki kişinin `user_id`'siyle filtrelenir; başka kişinin verisi hiçbir yoldan istemciye gitmez.
- Fotoğraflar Vercel Blob'da private; yol `<bucket>/<user_id>/<dosya>`. `/api/foto/...` route'u yolun sahibi oturumdaki kişi değilse 404 verir.
- Tarayıcı veritabanına ve Blob'a doğrudan bağlanmaz.

## Yönetici

- `/admin`: kişiler ve sayıları, kişi silme (veritabanı + fotoğraflar), şema güncelleme.
- Yönetici çerezi yalnızca `APP_KEY` bilen cihazda oluşur; kişi hesabından bağımsızdır.

## Dikkat edilecekler

- GitHub deposu herkese açık. Kodda gizli bilgi yok; `.env*` dosyaları depoya girmez. İstersen GitHub → Settings → Change visibility ile kapat.
- Kişisel bağlantıyı mesajlaşma uygulamalarında paylaşma; ekran görüntüsünde görünmesin.
- Ücretsiz Neon projesi uzun süre kullanılmazsa uyku moduna geçer; ilk açılış 1–2 saniye gecikebilir, veri kaybolmaz.
- Vercel Blob ücretsiz kotası 1 GB. Parça başı ~150 KB ile birkaç bin parça sığar.
- AI etiketleme parça başına bir Claude çağrısı yapar (küçük resim, kısa cevap). Maliyet parça başına yaklaşık 0,01 ₺–0,05 ₺ düzeyinde; aylık kullanım Anthropic Console'dan takip edilir. Anahtar yoksa ya da çağrı başarısız olursa parça varsayılan etiketlerle yine kaydedilir.
- Arka plan silme tamamen telefonda çalışır; fotoğraf hiçbir dış servise gitmez. İlk kullanımda ~80 MB model iner (Wi-Fi önerilir), sonra tarayıcı önbelleğinde kalır.
- Fotoğraflar `items/<kişi_id>/<parça_id>.webp` yolunda durur. Parça silinince ve kişi silinince Blob'dan da silinir.

## Yol haritası notu (kullanıcı isteği, 03.12.2026)

- Gardrop sekmesinde gerçek gardrop görünümü: parça fotoğrafları askıda/rafta gibi gruplanmış.
- Kombin oluştururken ortam seçimi: iş, kafe, akşam yemeği, şık, parti, günlük, spor; mevsim seçimi (otomatik tarih + elle değiştirilebilir). Öneri bu iki seçime göre gelir. (Aşama 3'te yapıldı; `lib/outfit/engine.ts`, kurallar `RULES` tablosunda düzenlenebilir.)
