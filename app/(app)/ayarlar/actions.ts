"use server";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createWardrobe, deleteWardrobe, normalizeWardrobeColor, normalizeWardrobeKind, updateWardrobe } from "@/lib/data/wardrobes";
import { normalizeGender, rotateUserKey, updateUserProfile } from "@/lib/data/users";
import { LONG_COOKIE_SECONDS, USER_COOKIE, cookieBase } from "@/lib/auth-shared";
import { createFeedback } from "@/lib/data/feedback";
import { redirect } from "next/navigation";

export async function addWardrobeAction(form: FormData) {
  const user = await requireUser();
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const color = normalizeWardrobeColor(form.get("color"));
  if (name.length < 1) return;
  const kind = normalizeWardrobeKind(form.get("kind") || null, name);
  await createWardrobe(user.id, name, color, kind);
  revalidatePath("/ayarlar");
  revalidatePath("/");
}

export async function updateWardrobeAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const color = normalizeWardrobeColor(form.get("color"));
  if (!id || name.length < 1) return;
  const kind = normalizeWardrobeKind(form.get("kind"), name);
  await updateWardrobe(user.id, id, name, color, kind);
  revalidatePath("/ayarlar");
  revalidatePath("/", "layout");
}

export async function deleteWardrobeAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  if (!id) return;
  await deleteWardrobe(user.id, id);
  revalidatePath("/ayarlar");
  revalidatePath("/");
}

export async function updateProfileAction(form: FormData) {
  const user = await requireUser();
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const gender = normalizeGender(form.get("gender") ?? user.gender);
  if (name.length < 2) return;
  await updateUserProfile(user.id, name, gender);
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

export async function sendFeedbackAction(form: FormData) {
  const user = await requireUser();
  try {
    await createFeedback(user.id, String(form.get("kind") ?? ""), String(form.get("message") ?? ""));
  } catch (e) {
    redirect(`/ayarlar?gb_hata=${encodeURIComponent(e instanceof Error ? e.message : "Gönderilemedi")}#geribildirim`);
  }
  revalidatePath("/ayarlar");
  redirect("/ayarlar?gb=1#geribildirim");
}
