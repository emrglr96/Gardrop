import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readPhoto } from "@/lib/storage";
import { isParticipant } from "@/lib/data/chats";

/**
 * Private Blob'daki fotoğrafı yetkili kişiye akıtır.
 * Yol: /api/foto/<bucket>/<user_id|chat_id>/<dosya>. items/fits sahibine, chat katılımcısına verilir.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Yetkisiz", { status: 401 });

  const { path } = await params;
  const [bucket, owner, ...rest] = path;
  // items/fits: <user_id> sahibi; chat: <chat_id> katılımcısı
  const allowed =
    rest.length === 1 &&
    ((["items", "fits"].includes(bucket) && owner === user.id) || (bucket === "chat" && (await isParticipant(user.id, owner))));
  if (!allowed) return new NextResponse("Bulunamadı", { status: 404 });

  const result = await readPhoto(path.join("/"), request.headers.get("if-none-match") ?? undefined);
  if (!result) return new NextResponse("Bulunamadı", { status: 404 });

  if (result.statusCode === 304) {
    return new NextResponse(null, {
      status: 304,
      headers: { ETag: result.blob.etag, "Cache-Control": "private, max-age=0, must-revalidate" },
    });
  }
  return new NextResponse(result.stream, {
    headers: {
      "Content-Type": result.blob.contentType ?? "image/webp",
      "X-Content-Type-Options": "nosniff",
      ETag: result.blob.etag,
      // Kişisel fotoğraf: paylaşımlı önbelleğe girmesin, tarayıcı ETag ile doğrulasın.
      "Cache-Control": "private, max-age=86400, must-revalidate",
    },
  });
}
