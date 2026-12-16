import "server-only";
import { sql } from "@/lib/db";
import { randomKey, sha256Hex } from "@/lib/crypto";
import { DEFAULT_WARDROBES, GENDERS, type Gender } from "@/lib/constants";
import { deletePrefix, deleteUserPhotos } from "@/lib/storage";
import type { User } from "@/lib/types";


export async function findUserByKey(key: string): Promise<User | null> {
  const hash = await sha256Hex(key);
  const rows = await sql()`
    select id, name, gender, created_at, last_seen_at from users where key_hash = ${hash} limit 1`;
  return (rows[0] as User | undefined) ?? null;
}

/** Yeni kişi oluşturur, varsayılan gardropları açar; kişisel anahtarı (bir kez) döndürür. */
export function normalizeGender(g: unknown): Gender {
  return (GENDERS as readonly string[]).includes(String(g)) ? (g as Gender) : "erkek";
}

export async function createUser(name: string, gender: Gender, inviteCode: string | null = null): Promise<{ user: User; key: string }> {
  const key = randomKey();
  const key_hash = await sha256Hex(key);
  const q = sql();
  const rows = await q`
    insert into users (name, key_hash, gender, invite_code, last_seen_at)
    values (${name}, ${key_hash}, ${gender}, ${inviteCode}, now())
    returning id, name, gender, created_at, last_seen_at`;
  const user = rows[0] as User;
  const defaults = DEFAULT_WARDROBES[gender];
  for (let i = 0; i < defaults.length; i++) {
    const w = defaults[i];
    await q`insert into wardrobes (user_id, name, color, icon, sort_order) values (${user.id}, ${w.name}, ${w.color}, ${w.kind}, ${i})`;
  }
  return { user, key };
}

export async function touchUser(userId: string) {
  await sql()`update users set last_seen_at = now() where id = ${userId}`;
}

export async function updateUserProfile(userId: string, name: string, gender: Gender) {
  await sql()`update users set name = ${name}, gender = ${gender} where id = ${userId}`;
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
  invite_label: string | null;
}

export async function listUsersForAdmin(): Promise<AdminUserRow[]> {
  const rows = await sql()`
    select u.id, u.name, u.gender, u.created_at, u.last_seen_at,
      (select count(*)::int from items i where i.user_id = u.id) as item_count,
      (select count(*)::int from wears w where w.user_id = u.id) as wear_count,
      (select coalesce(nullif(i.label, ''), i.code) from invites i where i.code = u.invite_code) as invite_label
    from users u order by u.created_at`;
  return rows as AdminUserRow[];
}

/** Kişiyi, tüm verisini ve Blob'daki fotoğraflarını siler. */
export async function deleteUserCompletely(userId: string) {
  await deleteUserPhotos(userId);
  // Katıldığı sohbetlerin fotoğrafları (chat/<chat_id>/) — tablo yoksa geç
  try {
    const chats = (await sql()`select id from chats where user_a = ${userId} or user_b = ${userId}`) as { id: string }[];
    for (const c of chats) await deletePrefix(`chat/${c.id}/`).catch(() => undefined);
  } catch {
    /* chats tablosu henüz yok */
  }
  await sql()`delete from users where id = ${userId}`;
}


export async function getUserById(id: string): Promise<User | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = (await sql()`select id, name, gender, created_at, last_seen_at from users where id = ${id} limit 1`) as unknown as User[];
  return rows[0] ?? null;
}
