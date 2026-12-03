import "server-only";
import { sql } from "@/lib/db";
import type { Item, Outfit } from "@/lib/types";
import { OCCASIONS, type Occasion } from "@/lib/constants";
import { orderItems, outfitSignature } from "@/lib/outfit/engine";

export interface OutfitWithItems extends Outfit {
  items: Item[];
  wear_count: number;
  last_worn: string | null;
}

const hydrateItem = (r: Record<string, unknown>): Item => {
  const it = r as unknown as Item;
  return { ...it, price: it.price == null ? null : Number(it.price) };
};

async function attachItems(userId: string, outfits: Outfit[]): Promise<OutfitWithItems[]> {
  if (!outfits.length) return [];
  const ids = outfits.map((o) => o.id);
  const rows = (await sql()`
    select oi.outfit_id, i.* from outfit_items oi join items i on i.id = oi.item_id
    where oi.outfit_id = any(${ids}::uuid[]) and i.user_id = ${userId}`) as Record<string, unknown>[];
  const stats = (await sql()`
    select outfit_id, count(*)::int as wear_count, max(worn_on)::text as last_worn
    from wears where user_id = ${userId} and outfit_id = any(${ids}::uuid[]) group by outfit_id`) as {
    outfit_id: string;
    wear_count: number;
    last_worn: string | null;
  }[];
  const byOutfit = new Map<string, Item[]>();
  for (const r of rows) {
    const oid = String(r.outfit_id);
    const list = byOutfit.get(oid) ?? [];
    list.push(hydrateItem(r));
    byOutfit.set(oid, list);
  }
  const st = new Map(stats.map((s) => [s.outfit_id, s]));
  return outfits.map((o) => ({
    ...o,
    items: orderItems(byOutfit.get(o.id) ?? []),
    wear_count: st.get(o.id)?.wear_count ?? 0,
    last_worn: st.get(o.id)?.last_worn ?? null,
  }));
}

export async function listOutfits(userId: string): Promise<OutfitWithItems[]> {
  const rows = (await sql()`
    select * from outfits where user_id = ${userId} order by favorite desc, created_at desc`) as unknown as Outfit[];
  return attachItems(userId, rows);
}

export async function getOutfit(userId: string, id: string): Promise<OutfitWithItems | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = (await sql()`select * from outfits where id = ${id} and user_id = ${userId} limit 1`) as unknown as Outfit[];
  if (!rows[0]) return null;
  return (await attachItems(userId, rows))[0];
}

/** Parçanın yer aldığı kombinler. */
export async function listOutfitsForItem(userId: string, itemId: string): Promise<OutfitWithItems[]> {
  const rows = (await sql()`
    select o.* from outfits o join outfit_items oi on oi.outfit_id = o.id
    where o.user_id = ${userId} and oi.item_id = ${itemId} order by o.created_at desc`) as unknown as Outfit[];
  return attachItems(userId, rows);
}

export async function listSignatures(userId: string): Promise<Set<string>> {
  const rows = (await sql()`select signature from outfits where user_id = ${userId}`) as { signature: string }[];
  return new Set(rows.map((r) => r.signature));
}

/** Kombini kaydeder; aynı imza varsa mevcut olanı döner. Parçalar kişiye ait olmalı. */
export async function saveOutfit(userId: string, itemIds: string[], name: string | null = null): Promise<Outfit> {
  const ids = Array.from(new Set(itemIds.filter((x) => /^[0-9a-f-]{36}$/i.test(x))));
  if (ids.length < 2) throw new Error("Kombin için en az iki parça gerekir.");
  const owned = (await sql()`select id from items where user_id = ${userId} and id = any(${ids}::uuid[])`) as { id: string }[];
  if (owned.length !== ids.length) throw new Error("Parça bulunamadı.");
  const signature = outfitSignature(ids);
  const existing = (await sql()`select * from outfits where user_id = ${userId} and signature = ${signature} limit 1`) as unknown as Outfit[];
  if (existing[0]) return existing[0];
  const [o] = (await sql()`
    insert into outfits (user_id, name, signature) values (${userId}, ${name}, ${signature}) returning *`) as unknown as Outfit[];
  for (const id of ids) await sql()`insert into outfit_items (outfit_id, item_id) values (${o.id}, ${id}) on conflict do nothing`;
  return o;
}

export async function renameOutfit(userId: string, id: string, name: string | null) {
  await sql()`update outfits set name = ${name} where id = ${id} and user_id = ${userId}`;
}

export async function setFavorite(userId: string, id: string, favorite: boolean) {
  await sql()`update outfits set favorite = ${favorite} where id = ${id} and user_id = ${userId}`;
}

export async function deleteOutfit(userId: string, id: string) {
  await sql()`delete from outfits where id = ${id} and user_id = ${userId}`;
}

/** Son N günde parça başına giyim sayısı (motor: çok giyileni biraz geri çeker). */
export async function recentWearCounts(userId: string, days = 30): Promise<Record<string, number>> {
  const rows = (await sql()`
    select oi.item_id, count(*)::int as n
    from wears w join outfit_items oi on oi.outfit_id = w.outfit_id
    where w.user_id = ${userId} and w.worn_on >= current_date - ${days}::int
    group by oi.item_id`) as { item_id: string; n: number }[];
  return Object.fromEntries(rows.map((r) => [r.item_id, r.n]));
}

/** "Bugün giydim": kombin için giyim kaydı. Aynı gün aynı kombin tekrar yazılmaz. */
export async function logWear(userId: string, outfitId: string, wornOn: string, occasion: string | null) {
  const occ: Occasion | null = OCCASIONS.includes(occasion as Occasion) ? (occasion as Occasion) : null;
  const dup = (await sql()`
    select id from wears where user_id = ${userId} and outfit_id = ${outfitId} and worn_on = ${wornOn}::date limit 1`) as { id: string }[];
  if (dup[0]) return dup[0].id;
  const [w] = (await sql()`
    insert into wears (user_id, outfit_id, worn_on, occasion) values (${userId}, ${outfitId}, ${wornOn}::date, ${occ}) returning id`) as { id: string }[];
  return w.id;
}
