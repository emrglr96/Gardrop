import { describe, expect, it } from "vitest";
import { countGoodOutfits, purchaseImpact, suggestPurchases } from "./shopping";
import { CATEGORIES, COLORS, SEASONS, type Slot } from "@/lib/constants";
import type { Item } from "@/lib/types";

let n = 0;
function mk(p: Partial<Item> & { slot: Slot }): Item {
  n++;
  return {
    id: `i${n}`, user_id: "u", wardrobe_id: "w", name: null, category: CATEGORIES[p.slot][0], color_main: "siyah",
    color_secondary: null, pattern: "duz", formality: 2, seasons: [...SEASONS], warmth: 2, brand: null, price: null,
    bought_on: null, photo_path: "", thumb_path: "", status: "aktif", created_at: "", ...p,
  };
}
function rnd(seed: number) {
  let a = seed;
  return () => ((a = (a * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
function randomWardrobe(count: number, seed = 11): Item[] {
  const r = rnd(seed);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const slots: Slot[] = ["ust", "ust", "ust", "alt", "alt", "dis", "ayakkabi", "ayakkabi", "aksesuar", "tek_parca", "ic_giyim", "corap"];
  return Array.from({ length: count }, () => {
    const slot = pick(slots);
    return mk({ slot, category: pick(CATEGORIES[slot]), color_main: pick(COLORS), pattern: r() < 0.25 ? "cizgili" : "duz",
      formality: 1 + Math.floor(r() * 4), warmth: 1 + Math.floor(r() * 3), seasons: r() < 0.5 ? [...SEASONS] : [pick(SEASONS), pick(SEASONS)] });
  });
}

describe("alışveriş hesabı", () => {
  it("eksik slot alınınca kombin açılır", () => {
    const items = [mk({ slot: "ust", color_main: "beyaz", category: "gomlek", formality: 3 }), mk({ slot: "alt", color_main: "lacivert", category: "kumas_pantolon", formality: 3 })];
    expect(countGoodOutfits(items, "is", "ilkbahar")).toBe(0);
    const imp = purchaseImpact(items, { slot: "ayakkabi", category: "klasik", color_main: "siyah", formality: 4, warmth: 2, seasons: ["ilkbahar"] }, "ilkbahar", ["is"]);
    expect(imp[0].existing).toBe(0);
    expect(imp[0].opened).toBe(1);
  });

  it("uyumsuz parça az ya da hiç kombin açmaz", () => {
    const items = [
      mk({ slot: "ust", color_main: "beyaz", category: "gomlek", formality: 3 }),
      mk({ slot: "alt", color_main: "lacivert", category: "kumas_pantolon", formality: 3 }),
      mk({ slot: "ayakkabi", color_main: "siyah", category: "klasik", formality: 4 }),
    ];
    const good = purchaseImpact(items, { slot: "ust", category: "gomlek", color_main: "mavi", formality: 3, warmth: 2, seasons: ["ilkbahar"] }, "ilkbahar", ["is"])[0];
    const bad = purchaseImpact(items, { slot: "ust", category: "tisort", color_main: "turuncu", formality: 1, warmth: 1, seasons: ["yaz"] }, "ilkbahar", ["is"])[0];
    expect(good.opened).toBeGreaterThan(bad.opened);
    expect(bad.opened).toBe(0);
  });

  it("öneriler en çok açandan sıralı ve mevcut parçayı tekrar önermez", () => {
    const items = [
      mk({ slot: "ust", color_main: "beyaz", category: "gomlek", formality: 3 }),
      mk({ slot: "ust", color_main: "mavi", category: "gomlek", formality: 3 }),
      mk({ slot: "ayakkabi", color_main: "siyah", category: "klasik", formality: 4 }),
    ];
    const s = suggestPurchases(items, "is", "ilkbahar", 5);
    expect(s.length).toBeGreaterThan(0);
    expect(s[0].candidate.slot).toBe("alt");
    for (let i = 1; i < s.length; i++) expect(s[i - 1].opened).toBeGreaterThanOrEqual(s[i].opened);
    expect(s.some((x) => x.candidate.slot === "ust" && x.candidate.category === "gomlek" && x.candidate.color_main === "beyaz")).toBe(false);
  });

  it("300 parçada etki hesabı (7 ortam) ve öneri 2 saniyenin altında", () => {
    const items = randomWardrobe(300);
    const t0 = performance.now();
    purchaseImpact(items, { slot: "alt", category: "chino", color_main: "bej", formality: 2, warmth: 2, seasons: ["sonbahar"] }, "sonbahar");
    const t1 = performance.now();
    suggestPurchases(items, "kafe", "sonbahar", 5);
    const t2 = performance.now();
    expect(t1 - t0).toBeLessThan(2000);
    expect(t2 - t1).toBeLessThan(2000);
  });
});
