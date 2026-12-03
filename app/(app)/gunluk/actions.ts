"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { deleteWear, getWear, parseWearInput, updateWear } from "@/lib/data/wears";

export async function updateWearAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const w = await getWear(user.id, id);
  if (!w) return;
  const input = parseWearInput(form, { outfit_id: w.outfit_id, worn_on: w.worn_on });
  // Kombin seçimi formda yoksa mevcut kalsın
  if (!form.has("outfit_id")) input.outfit_id = w.outfit_id;
  await updateWear(user.id, id, input);
  revalidatePath("/", "layout");
  redirect(`/gunluk/${id}?kaydedildi=1`);
}

export async function deleteWearAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const w = await getWear(user.id, id);
  if (!w) return;
  await deleteWear(user.id, id);
  revalidatePath("/", "layout");
  redirect(`/gunluk?ay=${w.worn_on.slice(0, 7)}`);
}
