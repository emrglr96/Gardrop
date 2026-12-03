import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { randomKey, sha256Hex } from "@/lib/crypto";
import { DEFAULT_WARDROBES } from "@/lib/constants";
import type { User } from "@/lib/types";

/** Yeni kişi oluşturur, varsayılan gardropları açar; kişisel anahtarı (bir kez) döndürür. */
export async function createUser(name: string): Promise<{ user: User; key: string }> {
  const key = randomKey();
  const key_hash = await sha256Hex(key);
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from("users")
    .insert({ name, key_hash, last_seen_at: new Date().toISOString() })
    .select("id,name,created_at,last_seen_at")
    .single();
  if (error) throw new Error(error.message);
  const user = data as User;
  await sb.from("wardrobes").insert(
    DEFAULT_WARDROBES.map((w, i) => ({ user_id: user.id, name: w.name, icon: w.icon, sort_order: i })),
  );
  return { user, key };
}

export async function touchUser(userId: string) {
  await supabaseAdmin().from("users").update({ last_seen_at: new Date().toISOString() }).eq("id", userId);
}

export async function renameUser(userId: string, name: string) {
  const { error } = await supabaseAdmin().from("users").update({ name }).eq("id", userId);
  if (error) throw new Error(error.message);
}

/** Kişisel anahtarı yeniler (eski bağlantılar geçersiz olur). */
export async function rotateUserKey(userId: string): Promise<string> {
  const key = randomKey();
  const { error } = await supabaseAdmin()
    .from("users")
    .update({ key_hash: await sha256Hex(key) })
    .eq("id", userId);
  if (error) throw new Error(error.message);
  return key;
}

export interface AdminUserRow extends User {
  item_count: number;
  wear_count: number;
}

export async function listUsersForAdmin(): Promise<AdminUserRow[]> {
  const sb = supabaseAdmin();
  const { data: users, error } = await sb
    .from("users")
    .select("id,name,created_at,last_seen_at")
    .order("created_at");
  if (error) throw new Error(error.message);
  const rows: AdminUserRow[] = [];
  for (const u of (users ?? []) as User[]) {
    const [{ count: items }, { count: wears }] = await Promise.all([
      sb.from("items").select("id", { count: "exact", head: true }).eq("user_id", u.id),
      sb.from("wears").select("id", { count: "exact", head: true }).eq("user_id", u.id),
    ]);
    rows.push({ ...u, item_count: items ?? 0, wear_count: wears ?? 0 });
  }
  return rows;
}

/** Kişiyi, tüm verisini ve Storage'daki fotoğraflarını siler. */
export async function deleteUserCompletely(userId: string) {
  const sb = supabaseAdmin();
  for (const bucket of ["items", "fits"]) {
    const { data: files } = await sb.storage.from(bucket).list(userId, { limit: 1000 });
    if (files && files.length) {
      await sb.storage.from(bucket).remove(files.map((f) => `${userId}/${f.name}`));
    }
  }
  const { error } = await sb.from("users").delete().eq("id", userId);
  if (error) throw new Error(error.message);
}
