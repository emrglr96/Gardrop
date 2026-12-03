import "server-only";
import { sql } from "@/lib/db";
import { deletePhotos } from "@/lib/storage";
import { CATEGORIES, COLORS, PATTERNS, SEASONS, SLOTS, STATUSES, type Slot, type Status } from "@/lib/constants";
import type { Item } from "@/lib/types";

export interface ItemInput {
  wardrobe_id: string;
  name: string | null;
  slot: Slot;
  category: string;
  color_main: Item["color_main"];
  color_secondary: Item["color_secondary"];
  pattern: Item["pattern"];
  formality: number;
  seasons: Item["seasons"];
  warmth: number;
  brand: string | null;
  price: number | null;
  bought_on: string | null;
  status: Status;
}

const inList = (list: readonly string[], v: unknown) => list.includes(String(v));

/** Form verisini güvenli ItemInput'a çevirir (geçersiz değerlere varsayılan). */
export function parseItemInput(form: FormData, fallback: Partial<ItemInput> = {}): ItemInput {
  const slot: Slot = inList(SLOTS, form.get("slot")) ? (form.get("slot") as Slot) : (fallback.slot ?? "ust");
  const cats = CATEGORIES[slot];
  const category = inList(cats, form.get("category")) ? String(form.get("category")) : cats[0];
  const color = (v: unknown) => (inList(COLORS, v) ? (v as Item["color_main"]) : null);
  const seasons = form.getAll("seasons").map(String).filter((s) => inList(SEASONS, s)) as Item["seasons"];
  const num = (v: unknown, lo: number, hi: number, d: number) => Math.min(hi, Math.max(lo, Math.round(Number(v) || d)));
  const priceRaw = String(form.get("price") ?? "").replace(",", ".").trim();
  const price = priceRaw === "" ? null : Math.max(0, Number(priceRaw));
  const bought = String(form.get("bought_on") ?? "").trim();
  return {
    wardrobe_id: String(form.get("wardrobe_id") ?? fallback.wardrobe_id ?? ""),
    name: String(form.get("name") ?? "").trim().slice(0, 60) || null,
    slot,
    category,
    color_main: color(form.get("color_main")) ?? fallback.color_main ?? "siyah",
    color_secondary: color(form.get("color_secondary")),
    pattern: inList(PATTERNS, form.get("pattern")) ? (form.get("pattern") as Item["pattern"]) : "duz",
    formality: num(form.get("formality"), 1, 4, 2),
    seasons: seasons.length ? seasons : [...SEASONS],
    warmth: num(form.get("warmth"), 1, 3, 2),
    brand: String(form.get("brand") ?? "").trim().slice(0, 40) || null,
    price: price != null && Number.isFinite(price) ? price : null,
    bought_on: /^\d{4}-\d{2}-\d{2}$/.test(bought) ? bought : null,
    status: inList(STATUSES, form.get("status")) ? (form.get("status") as Status) : (fallback.status ?? "aktif"),
  };
}

function hydrate(r: Record<string, unknown>): Item {
  const it = r as unknown as Item;
  return { ...it, price: it.price == null ? null : Number(it.price) };
}

export interface ItemFilters {
  wardrobeId?: string;
  status?: Status | "hepsi";
}

export async function listItems(userId: string, f: ItemFilters = {}): Promise<Item[]> {
  const status = f.status ?? "aktif";
  const rows = await sql()`
    select * from items
    where user_id = ${userId}
      and (${f.wardrobeId ?? null}::uuid is null or wardrobe_id = ${f.wardrobeId ?? null}::uuid)
      and (${status === "hepsi"} or status = ${status === "hepsi" ? "aktif" : status})
    order by created_at desc`;
  return (rows as Record<string, unknown>[]).map(hydrate);
}

export async function getItem(userId: string, id: string): Promise<Item | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = await sql()`select * from items where id = ${id} and user_id = ${userId} limit 1`;
  return rows[0] ? hydrate(rows[0] as Record<string, unknown>) : null;
}

export async function createItem(
  userId: string,
  id: string,
  input: ItemInput,
  photo_path: string,
  thumb_path: string,
): Promise<Item> {
  const rows = await sql()`
    insert into items (id, user_id, wardrobe_id, name, slot, category, color_main, color_secondary, pattern, formality,
      seasons, warmth, brand, price, bought_on, photo_path, thumb_path, status)
    values (${id}, ${userId}, ${input.wardrobe_id}, ${input.name}, ${input.slot}, ${input.category}, ${input.color_main},
      ${input.color_secondary}, ${input.pattern}, ${input.formality}, ${input.seasons}, ${input.warmth}, ${input.brand},
      ${input.price}, ${input.bought_on}, ${photo_path}, ${thumb_path}, ${input.status})
    returning *`;
  return hydrate(rows[0] as Record<string, unknown>);
}

export async function updateItem(userId: string, id: string, input: ItemInput) {
  await sql()`
    update items set wardrobe_id = ${input.wardrobe_id}, name = ${input.name}, slot = ${input.slot}, category = ${input.category},
      color_main = ${input.color_main}, color_secondary = ${input.color_secondary}, pattern = ${input.pattern},
      formality = ${input.formality}, seasons = ${input.seasons}, warmth = ${input.warmth}, brand = ${input.brand},
      price = ${input.price}, bought_on = ${input.bought_on}, status = ${input.status}
    where id = ${id} and user_id = ${userId}`;
}

export async function setItemStatus(userId: string, id: string, status: Status) {
  await sql()`update items set status = ${status} where id = ${id} and user_id = ${userId}`;
}

/** Parçayı ve fotoğraflarını siler. */
export async function deleteItem(userId: string, id: string) {
  const it = await getItem(userId, id);
  if (!it) return;
  await sql()`delete from items where id = ${id} and user_id = ${userId}`;
  await deletePhotos([it.photo_path, it.thumb_path]).catch(() => undefined);
}

export interface ItemStats {
  wear_count: number;
  last_worn: string | null;
  outfit_count: number;
}

export async function itemStats(userId: string, id: string): Promise<ItemStats> {
  const [row] = await sql()`
    select
      (select count(*)::int from wears w join outfit_items oi on oi.outfit_id = w.outfit_id
         where oi.item_id = ${id} and w.user_id = ${userId}) as wear_count,
      (select max(w.worn_on)::text from wears w join outfit_items oi on oi.outfit_id = w.outfit_id
         where oi.item_id = ${id} and w.user_id = ${userId}) as last_worn,
      (select count(*)::int from outfit_items oi join outfits o on o.id = oi.outfit_id
         where oi.item_id = ${id} and o.user_id = ${userId}) as outfit_count`;
  return row as ItemStats;
}

export async function countItems(userId: string): Promise<number> {
  const [row] = await sql()`select count(*)::int as n from items where user_id = ${userId} and status = 'aktif'`;
  return (row as { n: number }).n;
}
