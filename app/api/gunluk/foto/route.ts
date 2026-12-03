import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getWear, setWearPhoto } from "@/lib/data/wears";
import { photoPath, putPhoto, storageConfigured } from "@/lib/storage";

export const maxDuration = 30;
const TYPES = new Set(["image/webp", "image/png", "image/jpeg"]);
const ext = (t: string) => (t === "image/png" ? "png" : t === "image/jpeg" ? "jpg" : "webp");

/** Mevcut günlük kaydının fotoğrafını değiştirir: FormData { wear_id, photo, thumb } */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  if (!storageConfigured()) return NextResponse.json({ error: "Fotoğraf deposu ayarlı değil." }, { status: 500 });
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  const wearId = String(form.get("wear_id") ?? "");
  const photo = form.get("photo");
  const thumb = form.get("thumb");
  if (!(photo instanceof Blob) || !(thumb instanceof Blob)) return NextResponse.json({ error: "Fotoğraf eksik." }, { status: 400 });
  if (!TYPES.has(photo.type) || !TYPES.has(thumb.type)) return NextResponse.json({ error: "Desteklenmeyen biçim." }, { status: 400 });
  if (photo.size > 4 * 1024 * 1024 || thumb.size > 1024 * 1024) return NextResponse.json({ error: "Fotoğraf çok büyük." }, { status: 413 });
  const w = await getWear(user.id, wearId);
  if (!w) return NextResponse.json({ error: "Kayıt bulunamadı." }, { status: 404 });
  const id = crypto.randomUUID();
  const pPath = photoPath("fits", user.id, `${id}.${ext(photo.type)}`);
  const tPath = photoPath("fits", user.id, `${id}_t.${ext(thumb.type)}`);
  await Promise.all([putPhoto(pPath, photo, photo.type), putPhoto(tPath, thumb, thumb.type)]);
  await setWearPhoto(user.id, wearId, pPath, tPath);
  return NextResponse.json({ ok: true, photo_path: pPath, thumb_path: tPath });
}
