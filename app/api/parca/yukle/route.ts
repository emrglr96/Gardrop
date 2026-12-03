import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getWardrobe } from "@/lib/data/wardrobes";
import { createItem } from "@/lib/data/items";
import { photoPath, putPhoto, storageConfigured } from "@/lib/storage";
import { tagItemPhoto, coerceTags, aiConfigured } from "@/lib/ai/tag";
import { guessSlotForWardrobe } from "@/lib/wardrobe-slot";

export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES = new Set(["image/webp", "image/png", "image/jpeg"]);
const ext = (t: string) => (t === "image/png" ? "png" : t === "image/jpeg" ? "jpg" : "webp");

/**
 * Parça yükleme: FormData { wardrobe_id, photo (≤1200px), thumb (≤300px), original? (etiketleme için) }.
 * Fotoğraflar Blob'a yazılır, AI etiketleme denenir (başarısızsa varsayılan etiketler), kayıt yazılır.
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  if (!storageConfigured()) return NextResponse.json({ error: "Fotoğraf deposu ayarlı değil." }, { status: 500 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }
  const wardrobeId = String(form.get("wardrobe_id") ?? "");
  const photo = form.get("photo");
  const thumb = form.get("thumb");
  const original = form.get("original"); // arka planı silinmemiş hali; etiketleme için (isteğe bağlı)
  if (!(photo instanceof Blob) || !(thumb instanceof Blob)) return NextResponse.json({ error: "Fotoğraf eksik." }, { status: 400 });
  if (!TYPES.has(photo.type) || !TYPES.has(thumb.type)) return NextResponse.json({ error: "Desteklenmeyen biçim." }, { status: 400 });
  if (photo.size > MAX_BYTES || thumb.size > 1024 * 1024) return NextResponse.json({ error: "Fotoğraf çok büyük." }, { status: 413 });

  const wardrobe = await getWardrobe(user.id, wardrobeId);
  if (!wardrobe) return NextResponse.json({ error: "Gardrop bulunamadı." }, { status: 404 });

  const id = crypto.randomUUID();
  const pPath = photoPath("items", user.id, `${id}.${ext(photo.type)}`);
  const tPath = photoPath("items", user.id, `${id}_t.${ext(thumb.type)}`);
  const tagSrc = original instanceof Blob && TYPES.has(original.type) && original.size <= MAX_BYTES ? original : photo;
  const bytes = new Uint8Array(await tagSrc.arrayBuffer());

  const [, , tags] = await Promise.all([
    putPhoto(pPath, photo, photo.type),
    putPhoto(tPath, thumb, thumb.type),
    tagItemPhoto(bytes, tagSrc.type as "image/webp" | "image/png" | "image/jpeg"),
  ]);

  const base = tags ?? coerceTags({ slot: guessSlotForWardrobe(wardrobe.kind), name: "" });
  const item = await createItem(
    user.id,
    id,
    { ...base, wardrobe_id: wardrobe.id, price: null, bought_on: null, status: "aktif" },
    pPath,
    tPath,
  );
  return NextResponse.json({ item, ai: Boolean(tags), aiAvailable: aiConfigured() });
}
