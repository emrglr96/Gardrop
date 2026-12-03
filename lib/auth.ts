import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { supabaseAdmin, supabaseConfigured } from "./supabase/admin";
import { sha256Hex } from "./crypto";
import { ADMIN_COOKIE, USER_COOKIE, isAdminCookie } from "./auth-shared";
import type { User } from "./types";

/** Çerezdeki kişisel anahtarı DB'de doğrular. İstek başına bir kez çalışır. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const store = await cookies();
  const key = store.get(USER_COOKIE)?.value;
  if (!key || !supabaseConfigured()) return null;
  const hash = await sha256Hex(key);
  const { data, error } = await supabaseAdmin()
    .from("users")
    .select("id,name,created_at,last_seen_at")
    .eq("key_hash", hash)
    .maybeSingle();
  if (error || !data) return null;
  return data as User;
});

/** Giriş yoksa /giris'e yönlendirir. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/giris");
  return user;
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return isAdminCookie(store.get(ADMIN_COOKIE)?.value);
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/giris");
}
