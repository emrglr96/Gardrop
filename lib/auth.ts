import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { dbConfigured } from "./db";
import { findUserByKey } from "./data/users";
import { ADMIN_COOKIE, USER_COOKIE, isAdminCookie } from "./auth-shared";
import type { User } from "./types";

/** Çerezdeki kişisel anahtarı DB'de doğrular. İstek başına bir kez çalışır. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const store = await cookies();
  const key = store.get(USER_COOKIE)?.value;
  if (!key || !dbConfigured()) return null;
  try {
    return await findUserByKey(key);
  } catch {
    // Tablo henüz kurulmamış olabilir; giriş ekranına düşer.
    return null;
  }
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
