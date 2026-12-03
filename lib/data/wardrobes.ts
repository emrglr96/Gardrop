import "server-only";
import { sql } from "@/lib/db";
import { WARDROBE_COLORS, type WardrobeColor } from "@/lib/constants";
import type { Wardrobe } from "@/lib/types";

export function normalizeWardrobeColor(c: unknown): WardrobeColor {
  return (WARDROBE_COLORS as readonly string[]).includes(String(c)) ? (c as WardrobeColor) : "tas";
}

export async function listWardrobes(userId: string): Promise<Wardrobe[]> {
  const rows = await sql()`
    select * from wardrobes where user_id = ${userId} order by sort_order, created_at`;
  return rows as Wardrobe[];
}

export async function createWardrobe(userId: string, name: string, color: WardrobeColor): Promise<Wardrobe> {
  const rows = await sql()`
    insert into wardrobes (user_id, name, color, sort_order)
    values (${userId}, ${name}, ${color},
      (select coalesce(max(sort_order), -1) + 1 from wardrobes where user_id = ${userId}))
    returning *`;
  return rows[0] as Wardrobe;
}

export async function updateWardrobe(userId: string, id: string, name: string, color: WardrobeColor) {
  await sql()`update wardrobes set name = ${name}, color = ${color} where id = ${id} and user_id = ${userId}`;
}

/** Boş olmayan gardrop silinmez (items.wardrobe_id restrict). */
export async function deleteWardrobe(userId: string, id: string): Promise<{ ok: boolean; reason?: string }> {
  const [{ n }] = await sql()`
    select count(*)::int as n from items where wardrobe_id = ${id} and user_id = ${userId}`;
  if (n > 0) return { ok: false, reason: "Bu gardropta parça var. Önce parçaları taşı veya sil." };
  await sql()`delete from wardrobes where id = ${id} and user_id = ${userId}`;
  return { ok: true };
}
