import "server-only";
import { put, del, get, list } from "@vercel/blob";

/**
 * Fotoğraflar Vercel Blob'da, private erişimle durur. Yol: "<bucket>/<user_id>/<dosya>".
 * Dışarıdan açılamaz; /api/foto/<yol> route'u kimliği doğrulayıp akıtır.
 */
export type Bucket = "items" | "fits" | "chat";

export function photoPath(bucket: Bucket, userId: string, file: string): string {
  return `${bucket}/${userId}/${file}`;
}

export async function putPhoto(path: string, body: Blob | ArrayBuffer | Uint8Array, contentType = "image/webp") {
  const res = await put(path, body as Blob, {
    access: "private",
    contentType,
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  return res.pathname;
}

export async function deletePhotos(paths: string[]) {
  const valid = paths.filter(Boolean);
  if (valid.length === 0) return;
  await del(valid);
}

/** Yolu yetkili kişi için akıtır. Yol prefix'i çağıran tarafından doğrulanmış olmalı. */
export async function readPhoto(path: string, ifNoneMatch?: string) {
  return get(path, { access: "private", ifNoneMatch });
}

/** Bir önekin altındaki her şeyi siler (örn. chat/<chat_id>/). */
export async function deletePrefix(prefix: string) {
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    if (page.blobs.length) await del(page.blobs.map((b) => b.url));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
}

/** Kişinin tüm fotoğraflarını siler (hesap silme). */
export async function deleteUserPhotos(userId: string) {
  for (const bucket of ["items", "fits"] as Bucket[]) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: `${bucket}/${userId}/`, cursor, limit: 1000 });
      if (page.blobs.length) await del(page.blobs.map((b) => b.url));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
}

export function storageConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}
