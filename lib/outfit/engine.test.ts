import { describe, expect, it } from "vitest";
import { missingForOutfits, suggestOutfits, outfitSignature } from "./engine";
import { CATEGORIES, COLORS, SEASONS, type Slot } from "@/lib/constants";
import type { Item } from "@/lib/types";

let n = 0;
function mk(p: Partial<Item> & { slot: Slot }): Item {
  n++;
  return {
    id: `i${n}`,
    user_id: "u",
    wardrobe_id: "w",
    name: null,
    category: CATEGORIES[p.slot][0],
    color_main: "siyah",
    color_secondary: null,
    pattern: "duz",
    formality: 2,
    seasons: [...SEASONS],
    warmth: 2,
    brand: null,
    price: null,
    bought_on: null,
    photo_path: "",
    thumb_path: "",
    status: "aktif",
    created_at: "",
    ...p,
  };
}

function rnd(seed: number) {
  let a = seed;
  return () => ((a = (a * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

function randomWardrobe(count: number, seed = 7): Item[] {
  const r = rnd(seed);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const slots: Slot[] = ["ust", "ust", "ust", "alt", "alt", "dis", "ayakkabi", "ayakkabi", "aksesuar", "tek_parca", "ic_giyim", "corap"];
  return Array.from({ length: count }, () => {
    const slot = pick(slots);
    return mk({
      slot,
      category: pick(CATEGORIES[slot]),
      color_main: pick(COLORS),
      pattern: r() < 0.25 ? "cizgili" : "duz",
      formality: 1 + Math.floor(r() * 4),
      warmth: 1 + Math.floor(r() * 3),
      seasons: r() < 0.5 ? [...SEASONS] : [pick(SEASONS), pick(SEASONS)],
    });
  });
}

describe("kombin motoru", () => {
  it("üst+alt+ayakkabı temel kombin üretir", () => {
    const items = [mk({ slot: "ust" }), mk({ slot: "alt" }), mk({ slot: "ayakkabi" })];
    const out = suggestOutfits(items, "gunluk", "yaz");
    expect(out).toHaveLength(1);
    expect(out[0].items.map((i) => i.slot).sort()).toEqual(["alt", "ayakkabi", "ust"]);
  });

  it("tek parça (elbise) üst+alt yerine geçer", () => {
    const items = [mk({ slot: "tek_parca", category: "elbise", formality: 4 }), mk({ slot: "ayakkabi", category: "klasik", formality: 4 })];
    const out = suggestOutfits(items, "sik", "yaz");
    expect(out[0].items.some((i) => i.slot === "tek_parca")).toBe(true);
  });

  it("iş için resmi parçalar spor parçalardan önce gelir", () => {
    const items = [
      mk({ slot: "ust", category: "gomlek", formality: 3, color_main: "beyaz" }),
      mk({ slot: "ust", category: "tisort", formality: 1, color_main: "kirmizi" }),
      mk({ slot: "alt", category: "kumas_pantolon", formality: 4, color_main: "lacivert" }),
      mk({ slot: "alt", category: "esofman", formality: 1, color_main: "gri" }),
      mk({ slot: "ayakkabi", category: "klasik", formality: 4 }),
      mk({ slot: "ayakkabi", category: "spor_ayakkabi", formality: 1 }),
    ];
    const [best] = suggestOutfits(items, "is", "ilkbahar", { count: 1 });
    const cats = best.items.map((i) => i.category);
    expect(cats).toContain("gomlek");
    expect(cats).toContain("kumas_pantolon");
    expect(cats).toContain("klasik");
  });

  it("spor için eşofman ve spor ayakkabı seçilir", () => {
    const items = [
      mk({ slot: "ust", category: "gomlek", formality: 3 }),
      mk({ slot: "ust", category: "tisort", formality: 1 }),
      mk({ slot: "alt", category: "kumas_pantolon", formality: 4 }),
      mk({ slot: "alt", category: "esofman", formality: 1 }),
      mk({ slot: "ayakkabi", category: "klasik", formality: 4 }),
      mk({ slot: "ayakkabi", category: "spor_ayakkabi", formality: 1 }),
    ];
    const [best] = suggestOutfits(items, "spor", "yaz", { count: 1 });
    expect(best.items.map((i) => i.category).sort()).toEqual(["esofman", "spor_ayakkabi", "tisort"]);
  });

  it("mevsime uymayan parça geride kalır, kışın dış katman eklenir", () => {
    const items = [
      mk({ slot: "ust", seasons: ["yaz"], warmth: 1 }),
      mk({ slot: "ust", seasons: ["kis"], warmth: 3 }),
      mk({ slot: "alt" }),
      mk({ slot: "ayakkabi", category: "bot", warmth: 3 }),
      mk({ slot: "dis", category: "kaban", warmth: 3 }),
    ];
    const [best] = suggestOutfits(items, "gunluk", "kis", { count: 1 });
    expect(best.items.find((i) => i.slot === "ust")?.seasons).toEqual(["kis"]);
    expect(best.items.some((i) => i.slot === "dis")).toBe(true);
    const [summer] = suggestOutfits(items, "gunluk", "yaz", { count: 1 });
    expect(summer.items.some((i) => i.slot === "dis")).toBe(false);
  });

  it("iki desenli ve çakışan renkler geride kalır", () => {
    const items = [
      mk({ slot: "ust", pattern: "cizgili", color_main: "kirmizi" }),
      mk({ slot: "ust", pattern: "duz", color_main: "beyaz" }),
      mk({ slot: "alt", pattern: "kareli", color_main: "yesil" }),
      mk({ slot: "alt", pattern: "duz", color_main: "lacivert" }),
      mk({ slot: "ayakkabi" }),
    ];
    const [best] = suggestOutfits(items, "gunluk", "yaz", { count: 1 });
    const patterned = best.items.filter((i) => i.pattern !== "duz").length;
    expect(patterned).toBeLessThanOrEqual(1);
    expect(best.items.map((i) => i.color_main)).not.toEqual(expect.arrayContaining(["kirmizi", "yesil"]));
  });

  it("kayıtlı imzalar yeniden önerilmez, imza sıradan bağımsızdır", () => {
    const items = [mk({ slot: "ust" }), mk({ slot: "alt" }), mk({ slot: "ayakkabi" })];
    const [only] = suggestOutfits(items, "gunluk", "yaz");
    expect(outfitSignature(only.items.map((i) => i.id).reverse())).toBe(only.signature);
    expect(suggestOutfits(items, "gunluk", "yaz", { excludeSignatures: new Set([only.signature]) })).toHaveLength(0);
  });

  it("farklı tohum farklı sıralama verebilir ama hep geçerli kombin döner", () => {
    const items = randomWardrobe(60);
    for (const seed of [1, 2, 3]) {
      const out = suggestOutfits(items, "kafe", "sonbahar", { seed, count: 5 });
      expect(out.length).toBeGreaterThan(0);
      for (const o of out) {
        expect(o.items.some((i) => i.slot === "ayakkabi")).toBe(true);
        expect(o.items.some((i) => i.slot === "tek_parca") || (o.items.some((i) => i.slot === "ust") && o.items.some((i) => i.slot === "alt"))).toBe(true);
        expect(o.items.filter((i) => i.slot === "aksesuar").length).toBeLessThanOrEqual(2);
      }
    }
  });

  it("300 parçada 2 saniyenin altında", () => {
    const items = randomWardrobe(300);
    const t0 = performance.now();
    const out = suggestOutfits(items, "is", "kis", { count: 5 });
    const ms = performance.now() - t0;
    expect(out.length).toBeGreaterThan(0);
    expect(ms).toBeLessThan(2000);
  });

  it("eksik parçaları bildirir", () => {
    expect(missingForOutfits([])).toEqual(["ust", "alt", "ayakkabi"]);
    expect(missingForOutfits([mk({ slot: "tek_parca" })])).toEqual(["ayakkabi"]);
    expect(missingForOutfits([mk({ slot: "ust" }), mk({ slot: "alt" }), mk({ slot: "ayakkabi" })])).toEqual([]);
  });
});
