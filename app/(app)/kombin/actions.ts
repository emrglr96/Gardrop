"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { deleteOutfit, getOutfit, logWear, renameOutfit, saveOutfit, setFavorite } from "@/lib/data/outfits";
import { toISODate } from "@/lib/format";

function back(form: FormData, fallback = "/kombin") {
  const b = String(form.get("back") ?? "");
  return b.startsWith("/") ? b : fallback;
}

export async function saveOutfitAction(form: FormData) {
  const user = await requireUser();
  const ids = String(form.get("ids") ?? "").split("|").filter(Boolean);
  let id: string;
  try {
    id = (await saveOutfit(user.id, ids)).id;
  } catch (e) {
    redirect(`${back(form)}${back(form).includes("?") ? "&" : "?"}hata=${encodeURIComponent(e instanceof Error ? e.message : "Kaydedilemedi")}`);
  }
  revalidatePath("/", "layout");
  redirect(`/kombin/${id}?yeni=1`);
}

export async function wearOutfitAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const o = await getOutfit(user.id, id);
  if (!o) return;
  const date = String(form.get("date") ?? "");
  await logWear(user.id, id, /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : toISODate(), String(form.get("occasion") ?? "") || null);
  revalidatePath("/", "layout");
  redirect(`${back(form, `/kombin/${id}`)}${back(form, `/kombin/${id}`).includes("?") ? "&" : "?"}giyildi=1`);
}

export async function favoriteOutfitAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const o = await getOutfit(user.id, id);
  if (!o) return;
  await setFavorite(user.id, id, !o.favorite);
  revalidatePath("/", "layout");
  redirect(back(form, `/kombin/${id}`));
}

export async function renameOutfitAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 60) || null;
  await renameOutfit(user.id, id, name);
  revalidatePath("/", "layout");
  redirect(`/kombin/${id}?kaydedildi=1`);
}

export async function deleteOutfitAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  await deleteOutfit(user.id, id);
  revalidatePath("/", "layout");
  redirect("/kombin");
}
