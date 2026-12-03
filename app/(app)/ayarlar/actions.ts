"use server";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createWardrobe, deleteWardrobe, renameWardrobe } from "@/lib/data/wardrobes";
import { renameUser, rotateUserKey } from "@/lib/data/users";
import { LONG_COOKIE_SECONDS, USER_COOKIE, cookieBase } from "@/lib/auth-shared";

export async function addWardrobeAction(form: FormData) {
  const user = await requireUser();
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const icon = String(form.get("icon") ?? "").trim().slice(0, 4) || null;
  if (name.length < 1) return;
  await createWardrobe(user.id, name, icon);
  revalidatePath("/ayarlar");
  revalidatePath("/");
}

export async function renameWardrobeAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const icon = String(form.get("icon") ?? "").trim().slice(0, 4) || null;
  if (!id || name.length < 1) return;
  await renameWardrobe(user.id, id, name, icon);
  revalidatePath("/ayarlar");
  revalidatePath("/");
}

export async function deleteWardrobeAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  if (!id) return;
  await deleteWardrobe(user.id, id);
  revalidatePath("/ayarlar");
  revalidatePath("/");
}

export async function renameUserAction(form: FormData) {
  const user = await requireUser();
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  if (name.length < 2) return;
  await renameUser(user.id, name);
  revalidatePath("/", "layout");
}

/** Kişisel bağlantıyı yeniler; bu cihazın çerezini de günceller. */
export async function rotateKeyAction() {
  const user = await requireUser();
  const key = await rotateUserKey(user.id);
  const store = await cookies();
  store.set(USER_COOKIE, key, { ...cookieBase, maxAge: LONG_COOKIE_SECONDS });
  revalidatePath("/ayarlar");
}

/** Bu cihazdaki anahtardan kişisel bağlantı üretir (anahtar DB'de hash'li; sadece çerezden okunabilir). */
export async function personalLink(): Promise<string | null> {
  const store = await cookies();
  const key = store.get(USER_COOKIE)?.value;
  if (!key) return null;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}/?u=${key}`;
}
