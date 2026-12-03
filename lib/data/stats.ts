import "server-only";
import { sql } from "@/lib/db";
import type { Item } from "@/lib/types";

export interface ItemWearRow extends Item {
  wear_count: number;
  last_worn: string | null;
}

/** Aktif parçalar + giyim sayısı ve son giyim (Özet ve giyim başı maliyet için). */
export async function itemsWithWear(userId: string): Promise<ItemWearRow[]> {
  const rows = (await sql()`
    select i.*,
      coalesce((select count(*)::int from wears w join outfit_items oi on oi.outfit_id = w.outfit_id
        where oi.item_id = i.id and w.user_id = ${userId}), 0) as wear_count,
      (select max(w.worn_on)::text from wears w join outfit_items oi on oi.outfit_id = w.outfit_id
        where oi.item_id = i.id and w.user_id = ${userId}) as last_worn
    from items i where i.user_id = ${userId} and i.status = 'aktif'
    order by i.created_at desc`) as Record<string, unknown>[];
  return rows.map((r) => {
    const it = r as unknown as ItemWearRow;
    return { ...it, price: it.price == null ? null : Number(it.price), wear_count: Number(it.wear_count) };
  });
}

export interface Overview {
  outfits: number;
  wears_total: number;
  wears_30: number;
  first_wear: string | null;
}

export async function overview(userId: string): Promise<Overview> {
  const [row] = (await sql()`
    select
      (select count(*)::int from outfits where user_id = ${userId}) as outfits,
      (select count(*)::int from wears where user_id = ${userId}) as wears_total,
      (select count(*)::int from wears where user_id = ${userId} and worn_on >= current_date - 30) as wears_30,
      (select min(worn_on)::text from wears where user_id = ${userId}) as first_wear`) as Overview[];
  return row;
}
