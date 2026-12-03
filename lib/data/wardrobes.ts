import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Wardrobe } from "@/lib/types";

export async function listWardrobes(userId: string): Promise<Wardrobe[]> {
  const { data, error } = await supabaseAdmin()
    .from("wardrobes")
    .select("*")
    .eq("user_id", userId)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as Wardrobe[];
}

export async function createWardrobe(userId: string, name: string, icon: string | null): Promise<Wardrobe> {
  const { data: last } = await supabaseAdmin()
    .from("wardrobes")
    .select("sort_order")
    .eq("user_id", userId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data, error } = await supabaseAdmin()
    .from("wardrobes")
    .insert({ user_id: userId, name, icon, sort_order: (last?.sort_order ?? -1) + 1 })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Wardrobe;
}

export async function renameWardrobe(userId: string, id: string, name: string, icon: string | null) {
  const { error } = await supabaseAdmin()
    .from("wardrobes")
    .update({ name, icon })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

/** Boş olmayan gardrop silinmez (items.wardrobe_id restrict). */
export async function deleteWardrobe(userId: string, id: string): Promise<{ ok: boolean; reason?: string }> {
  const { count } = await supabaseAdmin()
    .from("items")
    .select("id", { count: "exact", head: true })
    .eq("wardrobe_id", id)
    .eq("user_id", userId);
  if ((count ?? 0) > 0) return { ok: false, reason: "Bu gardropta parça var. Önce parçaları taşı veya sil." };
  const { error } = await supabaseAdmin().from("wardrobes").delete().eq("id", id).eq("user_id", userId);
  if (error) return { ok: false, reason: error.message };
  return { ok: true };
}
