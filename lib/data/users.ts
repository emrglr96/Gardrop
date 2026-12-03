import "server-only";
import { sql } from "@/lib/db";
import { randomKey, sha256Hex } from "@/lib/crypto";
import { DEFAULT_WARDROBES } from "@/lib/constants";
import { deleteUserPhotos } from "@/lib/storage";
import type { User } from "@/lib/types";


export async function findUserByKey(key: string): Promise<User | null> {
  const hash = await sha256Hex(key);
  const rows = await sql()`
    select id, name, created_at, last_seen_at from users where key_hash = ${hash} limit 1`;
  return (rows[0] as User | undefined) ?? null;
}

/** Yeni kişi oluşturur, varsayılan gardropları açar; kişisel anahtarı (bir kez) döndürür. */
export async function createUser(name: string): Promise<{ user: User; key: string }> {
  const key = randomKey();
  const key_hash = await sha256Hex(key);
  const q = sql();
  const rows = await q`
    insert into users (name, key_hash, last_seen_at) values (${name}, ${key_hash}, now())
    returning id, name, created_at, last_seen_at`;
  const user = rows[0] as User;
  for (let i = 0; i < DEFAULT_WARDROBES.length; i++) {
    const w = DEFAULT_WARDROBES[i];
    await q`insert into wardrobes (user_id, name, color, sort_order) values (${user.id}, ${w.name}, ${w.color}, ${i})`;
  }
  return { user, key };
}

export async function touchUser(userId: string) {
  await sql()`update users set last_seen_at = now() where id = ${userId}`;
}

export async function renameUser(userId: string, name: string) {
  await sql()`update users set name = ${name} where id = ${userId}`;
}

/** Kişisel anahtarı yeniler (eski bağlantılar geçersiz olur). */
export async function rotateUserKey(userId: string): Promise<string> {
  const key = randomKey();
  await sql()`update users set key_hash = ${await sha256Hex(key)} where id = ${userId}`;
  return key;
}

export interface AdminUserRow extends User {
  item_count: number;
  wear_count: number;
}

export async function listUsersForAdmin(): Promise<AdminUserRow[]> {
  const rows = await sql()`
    select u.id, u.name, u.created_at, u.last_seen_at,
      (select count(*)::int from items i where i.user_id = u.id) as item_count,
      (select count(*)::int from wears w where w.user_id = u.id) as wear_count
    from users u order by u.created_at`;
  return rows as AdminUserRow[];
}

/** Kişiyi, tüm verisini ve Blob'daki fotoğraflarını siler. */
export async function deleteUserCompletely(userId: string) {
  await deleteUserPhotos(userId);
  await sql()`delete from users where id = ${userId}`;
}

