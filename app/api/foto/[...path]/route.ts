import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readPhoto } from "@/lib/storage";

/**
 * Private Blob'daki fotoğrafı yetkili kişiye akıtır.
 * Yol: /api/foto/<bucket>/<user_id>/<dosya>. user_id oturumdakiyle eşleşmeli.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Yetkisiz", { status: 401 });

  const { path } = await params;
  const [bucket, owner, ...rest] = path;
  if (!["items", "fits"].includes(bucket) || owner !== user.id || rest.length !== 1) {
    return new NextResponse("Bulunamadı", { status: 404 });
  }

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
