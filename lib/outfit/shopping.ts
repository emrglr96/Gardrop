/**
 * Alışveriş hesabı: bir parça alınırsa kaç yeni (yeterince iyi) kombin açılır?
 * Saf fonksiyonlar; kombin motorundaki puanlama ile aynı mantık, ama sayım yapar.
 */
import { CATEGORIES, CATEGORY_LABELS, COLOR_LABELS, OCCASIONS, type Color, type Occasion, type Season, type Slot } from "@/lib/constants";
import type { Item } from "@/lib/types";
import { scoreOutfit } from "./engine";

/** Bu puanın üzerindeki kombinler "giyilebilir" sayılır (parça başı ortalama). */
export const GOOD_THRESHOLD = -1.2;

export interface Candidate {
  slot: Slot;
  category: string;
  color_main: Color;
  formality: number;
  warmth: number;
  seasons: Season[];
  pattern?: Item["pattern"];
  price?: number | null;
}

export function candidateToItem(c: Candidate, id = "__aday__"): Item {
  return {
    id,
    user_id: "",
    wardrobe_id: "",
    name: `${COLOR_LABELS[c.color_main]} ${CATEGORY_LABELS[c.category] ?? c.category}`,
    slot: c.slot,
    category: c.category,
    color_main: c.color_main,
    color_secondary: null,
    pattern: c.pattern ?? "duz",
    formality: c.formality,
    seasons: c.seasons,
    warmth: c.warmth,
    brand: null,
    price: c.price ?? null,
    bought_on: null,
    photo_path: "",
    thumb_path: "",
    status: "aktif",
    created_at: "",
  };
}

const CAP = { ust: 25, alt: 25, tek_parca: 10, ayakkabi: 12, dis: 8 } as const;

function pickSlot(items: Item[], slot: Slot, cap: number, must?: Item): Item[] {
  const list = items.filter((i) => i.slot === slot).slice(0, cap);
  if (must && must.slot === slot && !list.includes(must)) list.push(must);
  return list;
}

/**
 * Giyilebilir kombin sayısı. `must` verilirse yalnızca o parçayı içeren kombinler sayılır
 * (yeni parçanın açtığı kombinler). Dış katman yalnızca en iyi aday olarak denenir.
 */
export function countGoodOutfits(items: Item[], occasion: Occasion, season: Season, must?: Item): number {
  const active = items.filter((i) => i.status === "aktif");
  const tops = pickSlot(active, "ust", CAP.ust, must);
  const bottoms = pickSlot(active, "alt", CAP.alt, must);
  const ones = pickSlot(active, "tek_parca", CAP.tek_parca, must);
  const shoes = pickSlot(active, "ayakkabi", CAP.ayakkabi, must);
  const outers = pickSlot(active, "dis", CAP.dis, must);
  const wantOuter = season !== "yaz";
  let n = 0;
  const bases: Item[][] = [];
  for (const t of tops) for (const b of bottoms) if (!must || t === must || b === must || must.slot === "ayakkabi" || must.slot === "dis") bases.push([t, b]);
  for (const o of ones) if (!must || o === must || must.slot === "ayakkabi" || must.slot === "dis") bases.push([o]);
  for (const base of bases) {
    for (const shoe of shoes) {
      if (must && must.slot === "ayakkabi" && shoe !== must) continue;
      const core = [...base, shoe];
      if (must && must.slot === "dis") {
        if (scoreOutfit([...core, must], occasion, season) >= GOOD_THRESHOLD) n++;
        continue;
      }
      let best = scoreOutfit(core, occasion, season) + (wantOuter ? -0.5 : 0);
      for (const o of outers) best = Math.max(best, scoreOutfit([...core, o], occasion, season) + (wantOuter ? 0.5 : -1));
      if (best >= GOOD_THRESHOLD) n++;
    }
  }
  return n;
}

export interface Impact {
  occasion: Occasion;
  opened: number;   // bu parçayla açılan yeni kombin sayısı
  existing: number; // parça olmadan mevcut kombin sayısı
}

/** Adayın her ortam için açtığı kombin sayısı. */
export function purchaseImpact(items: Item[], candidate: Candidate, season: Season, occasions: readonly Occasion[] = OCCASIONS): Impact[] {
  const cand = candidateToItem(candidate);
  const all = [...items, cand];
  return occasions.map((occasion) => ({
    occasion,
    existing: countGoodOutfits(items, occasion, season),
    opened: countGoodOutfits(all, occasion, season, cand),
  }));
}

export interface PurchaseSuggestion {
  candidate: Candidate;
  label: string;
  opened: number;
}

const NEUTRALS: Color[] = ["siyah", "lacivert", "beyaz", "gri", "bej"];
const SUGGEST_CATS: Partial<Record<Slot, string[]>> = {
  ust: ["gomlek", "tisort", "kazak", "polo", "bluz"],
  alt: ["chino", "kot", "kumas_pantolon", "etek"],
  ayakkabi: ["sneaker", "klasik", "loafer", "bot"],
  dis: ["blazer", "ceket", "mont", "kaban"],
};
const FORMALITY_FOR: Record<Occasion, number> = { gunluk: 2, is: 3, kafe: 2, aksam_yemegi: 3, sik: 4, parti: 3, spor: 1 };

/**
 * Seçilen ortam + mevsim için en çok kombin açacak alımlar (en fazla `count`).
 * Aday uzayı: 4 slot × birkaç kategori × 5 nötr renk; mevcut bir parçayla aynı olan adaylar atlanır.
 */
export function suggestPurchases(items: Item[], occasion: Occasion, season: Season, count = 5, gender?: "kadin" | "erkek"): PurchaseSuggestion[] {
  const formality = FORMALITY_FOR[occasion];
  const warmth = season === "yaz" ? 1 : season === "kis" ? 3 : 2;
  const results: PurchaseSuggestion[] = [];
  const existing = new Set(items.filter((i) => i.status === "aktif").map((i) => `${i.slot}|${i.category}|${i.color_main}`));
  for (const [slot, cats] of Object.entries(SUGGEST_CATS) as [Slot, string[]][]) {
    for (const category of cats) {
      if (gender === "erkek" && (category === "etek" || category === "bluz")) continue;
      if (occasion === "spor" && !["tisort", "sweatshirt", "esofman", "sort", "sneaker", "spor_ayakkabi"].includes(category)) continue;
      if (!CATEGORIES[slot].includes(category)) continue;
      for (const color of NEUTRALS) {
        if (existing.has(`${slot}|${category}|${color}`)) continue;
        const candidate: Candidate = { slot, category, color_main: color, formality, warmth, seasons: [season] };
        const cand = candidateToItem(candidate);
        const opened = countGoodOutfits([...items, cand], occasion, season, cand);
        if (opened > 0) results.push({ candidate, label: cand.name!, opened });
      }
    }
  }
  if (occasion === "spor") {
    for (const [slot, category] of [["ust", "sweatshirt"], ["alt", "esofman"], ["alt", "sort"], ["ayakkabi", "spor_ayakkabi"]] as [Slot, string][]) {
      for (const color of NEUTRALS.slice(0, 3)) {
        if (existing.has(`${slot}|${category}|${color}`)) continue;
        const candidate: Candidate = { slot, category, color_main: color, formality: 1, warmth, seasons: [season] };
        const cand = candidateToItem(candidate);
        const opened = countGoodOutfits([...items, cand], occasion, season, cand);
        if (opened > 0) results.push({ candidate, label: cand.name!, opened });
      }
    }
  }
  results.sort((a, b) => b.opened - a.opened);
  // Aynı kategori/slot için en iyi rengi göster; çeşitlilik
  const seen = new Set<string>();
  const out: PurchaseSuggestion[] = [];
  for (const r of results) {
    const k = `${r.candidate.slot}|${r.candidate.category}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
    if (out.length >= count) break;
  }
  return out;
}
