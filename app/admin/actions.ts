"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_COOKIE, LONG_COOKIE_SECONDS, adminCookieValue, cookieBase, isAppKey } from "@/lib/auth-shared";
import { deleteUserCompletely } from "@/lib/data/users";
import { runSchema } from "@/lib/data/setup";

export async function adminGirisAction(form: FormData) {
  const key = String(form.get("key") ?? "");
  if (!isAppKey(key)) redirect("/admin/giris?hata=1");
  const v = await adminCookieValue();
  if (!v) redirect("/admin/giris?hata=1");
  (await cookies()).set(ADMIN_COOKIE, v, { ...cookieBase, maxAge: LONG_COOKIE_SECONDS });
  redirect("/admin");
}

export async function adminCikisAction() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/giris");
}

export async function deleteUserAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!id) return;
  await deleteUserCompletely(id);
  revalidatePath("/admin");
}

export async function runSchemaAction() {
  await requireAdmin();
  const r = await runSchema();
  revalidatePath("/admin");
  if (!r.ok) redirect(`/admin?hata=${encodeURIComponent(r.error)}`);
  redirect("/admin?kuruldu=1");
}
