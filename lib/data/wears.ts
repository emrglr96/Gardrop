import "server-only";
import { sql } from "@/lib/db";
import { deletePhotos } from "@/lib/storage";
import { OCCASIONS, type Occasion } from "@/lib/constants";
import type { Item, Wear } from "@/lib/types";
import { orderItems } from "@/lib/outfit/engine";

export interface WearWithOutfit extends Wear {
  outfit_name: string | null;
  items: Item[];
}

export interface WearInput {
  outfit_id: string | null;
  worn_on: string;
  occasion: Occasion | null;
  rating: number | null;
  note: string | null;
}

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

export function parseWearInput(form: FormData, fallback: Partial<WearInput> = {}): WearInput {
  const occ = String(form.get("occasion") ?? "");
  const rating = Number(form.get("rating"));
  const date = String(form.get("worn_on") ?? form.get("date") ?? "");
  const outfit = String(form.get("outfit_id") ?? "");
  return {
    outfit_id: isUuid(outfit) ? outfit : (fallback.outfit_id ?? null),
    worn_on: isDate(date) ? date : (fallback.worn_on ?? new Date().toISOString().slice(0, 10)),
    occasion: OCCASIONS.includes(occ as Occasion) ? (occ as Occasion) : null,
    rating: rating >= 1 && rating <= 5 ? Math.round(rating) : null,
    note: String(form.get("note") ?? "").trim().slice(0, 300) || null,
  };
}

const hydrateItem = (r: Record<string, unknown>): Item => {
  const it = r as unknown as Item;
  return { ...it, price: it.price == null ? null : Number(it.price) };
};

async function attach(userId: string, wears: (Wear & { outfit_name: string | null })[]): Promise<WearWithOutfit[]> {
  const oids = Array.from(new Set(wears.map((w) => w.outfit_id).filter((x): x is string => Boolean(x))));
  const by = new Map<string, Item[]>();
  if (oids.length) {
    const rows = (await sql()`
      select oi.outfit_id, i.* from outfit_items oi join items i on i.id = oi.item_id
      where oi.outfit_id = any(${oids}::uuid[]) and i.user_id = ${userId}`) as Record<string, unknown>[];
    for (const r of rows) {
      const k = String(r.outfit_id);
      by.set(k, [...(by.get(k) ?? []), hydrateItem(r)]);
    }
  }
  return wears.map((w) => ({ ...w, worn_on: String(w.worn_on).slice(0, 10), items: orderItems(by.get(w.outfit_id ?? "") ?? []) }));
}

/** Belirli ay (yyyy-mm) ya da son 60 gün. */
export async function listWears(userId: string, month?: string): Promise<WearWithOutfit[]> {
  const m = month && /^\d{4}-\d{2}$/.test(month) ? month : null;
  const rows = (await sql()`
    select w.*, w.worn_on::text as worn_on, o.name as outfit_name
    from wears w left join outfits o on o.id = w.outfit_id
    where w.user_id = ${userId}
      and (${m}::text is null or to_char(w.worn_on, 'YYYY-MM') = ${m}::text)
      and (${m}::text is not null or w.worn_on >= current_date - 60)
    order by w.worn_on desc, w.created_at desc`) as unknown as (Wear & { outfit_name: string | null })[];
  return attach(userId, rows);
}

export async function getWear(userId: string, id: string): Promise<WearWithOutfit | null> {
  if (!isUuid(id)) return null;
  const rows = (await sql()`
    select w.*, w.worn_on::text as worn_on, o.name as outfit_name
    from wears w left join outfits o on o.id = w.outfit_id
    where w.id = ${id} and w.user_id = ${userId} limit 1`) as unknown as (Wear & { outfit_name: string | null })[];
  if (!rows[0]) return null;
  return (await attach(userId, rows))[0];
}

export async function createWear(userId: string, input: WearInput, photo_path: string | null = null, thumb_path: string | null = null): Promise<Wear> {
  if (input.outfit_id) {
    const ok = (await sql()`select id from outfits where id = ${input.outfit_id} and user_id = ${userId}`) as { id: string }[];
    if (!ok[0]) input.outfit_id = null;
  }
  const [w] = (await sql()`
    insert into wears (user_id, outfit_id, worn_on, occasion, rating, note, photo_path, thumb_path)
    values (${userId}, ${input.outfit_id}, ${input.worn_on}::date, ${input.occasion}, ${input.rating}, ${input.note}, ${photo_path}, ${thumb_path})
    returning *, worn_on::text as worn_on`) as unknown as Wear[];
  return w;
}

export async function updateWear(userId: string, id: string, input: WearInput) {
  await sql()`
    update wears set outfit_id = ${input.outfit_id}, worn_on = ${input.worn_on}::date, occasion = ${input.occasion},
      rating = ${input.rating}, note = ${input.note}
    where id = ${id} and user_id = ${userId}`;
}

export async function setWearPhoto(userId: string, id: string, photo_path: string | null, thumb_path: string | null) {
  const old = await getWear(userId, id);
  if (!old) return;
  await sql()`update wears set photo_path = ${photo_path}, thumb_path = ${thumb_path} where id = ${id} and user_id = ${userId}`;
  const gone = [old.photo_path, old.thumb_path].filter((p): p is string => Boolean(p) && p !== photo_path && p !== thumb_path);
  if (gone.length) await deletePhotos(gone).catch(() => undefined);
}

export async function deleteWear(userId: string, id: string) {
  const w = await getWear(userId, id);
  if (!w) return;
  await sql()`delete from wears where id = ${id} and user_id = ${userId}`;
  const paths = [w.photo_path, w.thumb_path].filter((p): p is string => Boolean(p));
  if (paths.length) await deletePhotos(paths).catch(() => undefined);
}

/** Aylara göre giyim sayısı (Günlük başlığı ve Özet için). */
export async function wearMonths(userId: string): Promise<{ month: string; n: number }[]> {
  const rows = (await sql()`
    select to_char(worn_on, 'YYYY-MM') as month, count(*)::int as n
    from wears where user_id = ${userId} group by 1 order by 1 desc limit 24`) as { month: string; n: number }[];
  return rows;
}
