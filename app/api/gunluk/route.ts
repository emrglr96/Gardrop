import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createWear, parseWearInput } from "@/lib/data/wears";
import { photoPath, putPhoto, storageConfigured } from "@/lib/storage";

export const maxDuration = 30;
const TYPES = new Set(["image/webp", "image/png", "image/jpeg"]);
const ext = (t: string) => (t === "image/png" ? "png" : t === "image/jpeg" ? "jpg" : "webp");

/** Günlük kaydı: FormData { outfit_id?, worn_on, occasion?, rating?, note?, photo?, thumb? } */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }
  const input = parseWearInput(form);
  const photo = form.get("photo");
  const thumb = form.get("thumb");
  let pPath: string | null = null;
  let tPath: string | null = null;
  if (photo instanceof Blob && thumb instanceof Blob && photo.size > 0) {
    if (!storageConfigured()) return NextResponse.json({ error: "Fotoğraf deposu ayarlı değil." }, { status: 500 });
    if (!TYPES.has(photo.type) || !TYPES.has(thumb.type)) return NextResponse.json({ error: "Desteklenmeyen biçim." }, { status: 400 });
    if (photo.size > 4 * 1024 * 1024 || thumb.size > 1024 * 1024) return NextResponse.json({ error: "Fotoğraf çok büyük." }, { status: 413 });
    const id = crypto.randomUUID();
    pPath = photoPath("fits", user.id, `${id}.${ext(photo.type)}`);
    tPath = photoPath("fits", user.id, `${id}_t.${ext(thumb.type)}`);
    await Promise.all([putPhoto(pPath, photo, photo.type), putPhoto(tPath, thumb, thumb.type)]);
  }
  const wear = await createWear(user.id, input, pPath, tPath);
  return NextResponse.json({ wear });
}
