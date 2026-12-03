"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { deleteItem, getItem, parseItemInput, setItemStatus, updateItem } from "@/lib/data/items";
import { getWardrobe } from "@/lib/data/wardrobes";

export async function updateItemAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const current = await getItem(user.id, id);
  if (!current) return;
  const input = parseItemInput(form, current);
  if (!(await getWardrobe(user.id, input.wardrobe_id))) input.wardrobe_id = current.wardrobe_id;
  await updateItem(user.id, id, input);
  revalidatePath("/", "layout");
  redirect(`/parca/${id}?kaydedildi=1`);
}

export async function toggleArchiveAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const current = await getItem(user.id, id);
  if (!current) return;
  await setItemStatus(user.id, id, current.status === "arsiv" ? "aktif" : "arsiv");
  revalidatePath("/", "layout");
  redirect(`/parca/${id}`);
}

export async function deleteItemAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const current = await getItem(user.id, id);
  if (!current) return;
  await deleteItem(user.id, id);
  revalidatePath("/", "layout");
  redirect(`/gardrop/${current.wardrobe_id}`);
}
