import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { deleteMessage, isParticipant, listMessages, markRead, sendMessage } from "@/lib/data/chats";
import { photoPath, putPhoto, storageConfigured } from "@/lib/storage";

export const maxDuration = 30;
const TYPES = new Set(["image/webp", "image/png", "image/jpeg"]);
const ext = (t: string) => (t === "image/png" ? "png" : t === "image/jpeg" ? "jpg" : "webp");

async function auth(request: NextRequest, params: Promise<{ id: string }>) {
  const user = await getCurrentUser();
  const { id } = await params;
  if (!user || !(await isParticipant(user.id, id))) return null;
  return { user, id };
}

/** GET ?after=<iso> → yeni mesajlar (yoksa son 100). Okundu işaretler. */
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const a = await auth(request, ctx.params);
  if (!a) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
  const after = request.nextUrl.searchParams.get("after");
  const messages = await listMessages(a.id, after && !Number.isNaN(Date.parse(after)) ? after : null);
  if (messages.some((m) => m.sender_id !== a.user.id) || !after) await markRead(a.id, a.user.id);
  return NextResponse.json({ messages, now: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}

/** POST FormData { body?, photo?, thumb? } → mesaj */
export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const a = await auth(request, ctx.params);
  if (!a) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  const body = String(form.get("body") ?? "");
  const photo = form.get("photo");
  const thumb = form.get("thumb");
  let pPath: string | null = null;
  let tPath: string | null = null;
  if (photo instanceof Blob && thumb instanceof Blob && photo.size > 0) {
    if (!storageConfigured()) return NextResponse.json({ error: "Fotoğraf deposu ayarlı değil." }, { status: 500 });
    if (!TYPES.has(photo.type) || !TYPES.has(thumb.type)) return NextResponse.json({ error: "Desteklenmeyen biçim." }, { status: 400 });
    if (photo.size > 4 * 1024 * 1024 || thumb.size > 1024 * 1024) return NextResponse.json({ error: "Fotoğraf çok büyük." }, { status: 413 });
    const id = crypto.randomUUID();
    pPath = photoPath("chat", a.id, `${id}.${ext(photo.type)}`);
    tPath = photoPath("chat", a.id, `${id}_t.${ext(thumb.type)}`);
    await Promise.all([putPhoto(pPath, photo, photo.type), putPhoto(tPath, thumb, thumb.type)]);
  }
  try {
    const message = await sendMessage(a.id, a.user.id, body, pPath, tPath);
    return NextResponse.json({ message });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gönderilemedi" }, { status: 400 });
  }
}

/** DELETE ?mesaj=<id> → kendi mesajını siler */
export async function DELETE(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const a = await auth(request, ctx.params);
  if (!a) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
  const mid = request.nextUrl.searchParams.get("mesaj") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(mid)) return NextResponse.json({ error: "Geçersiz" }, { status: 400 });
  await deleteMessage(a.id, a.user.id, mid);
  return NextResponse.json({ ok: true });
}
