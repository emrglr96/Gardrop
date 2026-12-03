import "server-only";
import { sql } from "@/lib/db";
import {
  WARDROBE_COLORS,
  WARDROBE_KINDS,
  guessWardrobeKind,
  type WardrobeColor,
  type WardrobeKind,
} from "@/lib/constants";
import type { Wardrobe } from "@/lib/types";

export function normalizeWardrobeColor(c: unknown): WardrobeColor {
  return (WARDROBE_COLORS as readonly string[]).includes(String(c)) ? (c as WardrobeColor) : "tas";
}

export function normalizeWardrobeKind(k: unknown, name: string): WardrobeKind {
  return (WARDROBE_KINDS as readonly string[]).includes(String(k)) ? (k as WardrobeKind) : guessWardrobeKind(name);
}

function hydrate(row: Record<string, unknown>): Wardrobe {
  const w = row as unknown as Wardrobe;
  return { ...w, kind: normalizeWardrobeKind(w.icon, w.name) };
}

export async function listWardrobes(userId: string): Promise<Wardrobe[]> {
  const rows = await sql()`
    select w.*, (select count(*)::int from items i where i.wardrobe_id = w.id and i.status <> 'arsiv') as item_count
    from wardrobes w where w.user_id = ${userId} order by w.sort_order, w.created_at`;
  return (rows as Record<string, unknown>[]).map(hydrate);
}

export async function getWardrobe(userId: string, id: string): Promise<Wardrobe | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = await sql()`
    select w.*, (select count(*)::int from items i where i.wardrobe_id = w.id and i.status <> 'arsiv') as item_count
    from wardrobes w where w.id = ${id} and w.user_id = ${userId} limit 1`;
  return rows[0] ? hydrate(rows[0] as Record<string, unknown>) : null;
}

export async function createWardrobe(userId: string, name: string, color: WardrobeColor, kind: WardrobeKind): Promise<Wardrobe> {
  const rows = await sql()`
    insert into wardrobes (user_id, name, color, icon, sort_order)
    values (${userId}, ${name}, ${color}, ${kind},
      (select coalesce(max(sort_order), -1) + 1 from wardrobes where user_id = ${userId}))
    returning *`;
  return hydrate(rows[0] as Record<string, unknown>);
}

export async function updateWardrobe(userId: string, id: string, name: string, color: WardrobeColor, kind: WardrobeKind) {
  await sql()`update wardrobes set name = ${name}, color = ${color}, icon = ${kind} where id = ${id} and user_id = ${userId}`;
}

/** Boş olmayan gardrop silinmez (items.wardrobe_id restrict). */
export async function deleteWardrobe(userId: string, id: string): Promise<{ ok: boolean; reason?: string }> {
  const [{ n }] = await sql()`
    select count(*)::int as n from items where wardrobe_id = ${id} and user_id = ${userId}`;
  if (n > 0) return { ok: false, reason: "Bu gardropta parça var. Önce parçaları taşı veya sil." };
  await sql()`delete from wardrobes where id = ${id} and user_id = ${userId}`;
  return { ok: true };
}
