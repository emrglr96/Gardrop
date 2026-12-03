/**
 * Kombin motoru. Saf fonksiyon: veritabanı yok, tarayıcı yok; testlenebilir.
 * Girdi: aktif parçalar, ortam (iş, kafe, akşam yemeği, şık, parti, günlük, spor), mevsim.
 * Çıktı: puanlı kombinler (üst+alt ya da tek parça, ayakkabı; isteğe bağlı dış ve en fazla 2 aksesuar).
 */
import type { Color, Occasion, Season, Slot } from "@/lib/constants";
import type { Item } from "@/lib/types";

export interface OutfitSuggestion {
  items: Item[];
  score: number;
  reasons: string[];
  signature: string;
}

export interface EngineOptions {
  count?: number;
  seed?: number;
  /** Son 30 günde giyim sayısı (parça id → sayı). Çok giyilenler biraz geri çekilir. */
  recentWears?: Record<string, number>;
  /** Kayıtlı kombin imzaları; aynısı yeniden önerilmez. */
  excludeSignatures?: Set<string>;
}

interface OccasionRule {
  target: number;       // hedef resmiyet (1–4)
  min: number;
  max: number;
  accentBonus: number;  // canlı renk ödülü
  categories: Partial<Record<string, number>>; // kategori ödül/ceza
}

const RULES: Record<Occasion, OccasionRule> = {
  gunluk: { target: 2, min: 1, max: 3, accentBonus: 0, categories: {} },
  is: { target: 3.5, min: 3, max: 4, accentBonus: -0.5, categories: { gomlek: 1, blazer: 1, kumas_pantolon: 1, chino: 0.5, klasik: 1, loafer: 0.5, esofman: -3, sort: -3, terlik: -3, sandalet: -2, tisort: -1, sweatshirt: -1.5 } },
  kafe: { target: 2.5, min: 2, max: 3, accentBonus: 0.3, categories: { esofman: -1.5, terlik: -2 } },
  aksam_yemegi: { target: 3.5, min: 3, max: 4, accentBonus: 0.5, categories: { elbise: 1, blazer: 1, gomlek: 0.5, klasik: 0.5, loafer: 0.5, esofman: -3, sort: -2, terlik: -3, sneaker: -0.5 } },
  sik: { target: 4, min: 3, max: 4, accentBonus: 0.3, categories: { takim: 1.5, elbise: 1.5, blazer: 1, klasik: 1, kravat: 1, esofman: -3, sort: -3, terlik: -3, sneaker: -1, spor_ayakkabi: -2 } },
  parti: { target: 3.5, min: 2, max: 4, accentBonus: 1, categories: { elbise: 1, blazer: 0.5, esofman: -3, terlik: -3, spor_ayakkabi: -1.5 } },
  spor: { target: 1, min: 1, max: 2, accentBonus: 0.2, categories: { esofman: 1.5, sort: 1, tisort: 1, sweatshirt: 1, spor_ayakkabi: 2, sneaker: 1, gomlek: -3, blazer: -3, klasik: -3, loafer: -2, kot: -1, kumas_pantolon: -3, elbise: -2, takim: -3 } },
};

const NEUTRAL: ReadonlySet<Color> = new Set<Color>(["siyah", "beyaz", "gri", "lacivert", "bej", "kahve", "haki"]);
const CLASH: [Color, Color][] = [
  ["kirmizi", "pembe"], ["kirmizi", "turuncu"], ["kirmizi", "yesil"], ["kirmizi", "mor"],
  ["turuncu", "pembe"], ["turuncu", "mor"], ["yesil", "mor"], ["yesil", "pembe"], ["sari", "pembe"], ["bordo", "kirmizi"],
  ["kahve", "siyah"], ["lacivert", "siyah"],
];
const clashes = (a: Color, b: Color) => CLASH.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

const WARMTH_TARGET: Record<Season, number> = { yaz: 1, ilkbahar: 1.7, sonbahar: 2.2, kis: 2.8 };

/** Deterministik küçük rastgelelik (Yenile için). */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function outfitSignature(itemIds: string[]): string {
  return [...itemIds].sort().join("|");
}

/** Tek parça puanı: ortam + mevsim uyumu. */
function itemScore(it: Item, occ: Occasion, season: Season, recent: Record<string, number>): number {
  const r = RULES[occ];
  let s = 0;
  const df = Math.abs(it.formality - r.target);
  s -= df * 1.2;
  if (it.formality < r.min || it.formality > r.max) s -= 2.5;
  s += r.categories[it.category] ?? 0;
  if (!it.seasons.includes(season)) s -= 4;
  const dw = Math.abs(it.warmth - WARMTH_TARGET[season]);
  s -= dw * 0.8;
  if (season === "yaz" && it.warmth === 3) s -= 3;
  if (season === "kis" && it.warmth === 1 && (it.slot === "dis" || it.slot === "ayakkabi")) s -= 1.5;
  if (!NEUTRAL.has(it.color_main)) s += r.accentBonus;
  s -= Math.min(3, recent[it.id] ?? 0) * 0.4;
  return s;
}

/** Bütün olarak uyum: renk, desen, resmiyet tutarlılığı. */
function harmony(items: Item[], occ: Occasion, season: Season): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let s = 0;
  const main = items.filter((i) => i.slot !== "aksesuar");
  const colors = main.map((i) => i.color_main);
  const accents = colors.filter((c) => !NEUTRAL.has(c));
  const uniqAccents = new Set(accents);
  if (uniqAccents.size === 0) {
    s += 0.8;
    reasons.push("Nötr tonlar, güvenli uyum");
  } else if (uniqAccents.size === 1) {
    s += 1.2;
  } else if (uniqAccents.size === 2) {
    s -= 0.5;
  } else {
    s -= 2.5;
  }
  let clash = false;
  for (let i = 0; i < colors.length; i++)
    for (let j = i + 1; j < colors.length; j++) if (clashes(colors[i], colors[j])) clash = true;
  if (clash) s -= 3;
  // Üst-alt aynı canlı renk: tekdüze
  const top = main.find((i) => i.slot === "ust");
  const bottom = main.find((i) => i.slot === "alt");
  if (top && bottom) {
    if (top.color_main === bottom.color_main && !NEUTRAL.has(top.color_main)) s -= 1.5;
    if (top.color_main === "siyah" && bottom.color_main === "siyah" && (occ === "sik" || occ === "parti" || occ === "aksam_yemegi")) {
      s += 0.5;
      reasons.push("Siyah üzerine siyah, akşam için şık");
    }
    if (top.color_main === "beyaz" && NEUTRAL.has(bottom.color_main)) reasons.push("Beyaz üst, kolay uyum");
  }
  const patterned = main.filter((i) => i.pattern !== "duz").length;
  if (patterned >= 2) s -= 2.5;
  else if (patterned === 1) reasons.push("Tek desenli parça, dengeli");
  // Resmiyet tutarlılığı
  const fs = main.map((i) => i.formality);
  const spread = Math.max(...fs) - Math.min(...fs);
  if (spread >= 2) s -= 1.5 * (spread - 1);
  // Mevsim notu
  const outer = items.find((i) => i.slot === "dis");
  if (season === "kis" && !outer) s -= 1.5;
  if (season === "kis" && outer) reasons.push("Kış için dış katman var");
  if (season === "yaz" && outer && outer.warmth >= 2) s -= 2;
  if (season === "yaz" && !outer) reasons.push("Yaz için hafif");
  return { score: s, reasons };
}

/** Bir kombinin parça başı ortalama puanı (alışveriş sayımı ile motor aynı ölçüyü kullanır). */
export function scoreOutfit(items: Item[], occasion: Occasion, season: Season, recent: Record<string, number> = {}): number {
  if (items.length === 0) return -Infinity;
  const sum = items.reduce((a, i) => a + itemScore(i, occasion, season, recent), 0) + harmony(items, occasion, season).score;
  return sum / items.length;
}

function topN<T>(arr: T[], n: number, key: (t: T) => number): T[] {
  return [...arr].sort((a, b) => key(b) - key(a)).slice(0, n);
}

export function suggestOutfits(items: Item[], occasion: Occasion, season: Season, opts: EngineOptions = {}): OutfitSuggestion[] {
  const count = opts.count ?? 5;
  const rnd = mulberry32(opts.seed ?? 1);
  const recent = opts.recentWears ?? {};
  const exclude = opts.excludeSignatures ?? new Set<string>();
  const active = items.filter((i) => i.status === "aktif");
  const by = (slot: Slot) => active.filter((i) => i.slot === slot);
  const sc = new Map<string, number>();
  for (const it of active) sc.set(it.id, itemScore(it, occasion, season, recent) + (rnd() - 0.5) * 0.6);
  const S = (it: Item) => sc.get(it.id) ?? 0;

  const tops = topN(by("ust"), 40, S);
  const bottoms = topN(by("alt"), 40, S);
  const ones = topN(by("tek_parca"), 20, S);
  const shoes = topN(by("ayakkabi"), 20, S);
  const outers = topN(by("dis"), 15, S);
  const accs = topN(by("aksesuar"), 12, S);

  // Gövde adayları: üst+alt ya da tek parça
  const bases: Item[][] = [];
  for (const t of tops) for (const b of bottoms) bases.push([t, b]);
  for (const o of ones) bases.push([o]);
  if (bases.length === 0) return [];

  const results: OutfitSuggestion[] = [];
  const seen = new Set<string>();
  const wantOuter = season === "kis" || season === "sonbahar" || season === "ilkbahar";

  for (const base of bases) {
    const shoeList = shoes.length ? shoes.slice(0, 6) : [null];
    for (const shoe of shoeList) {
      const core = shoe ? [...base, shoe] : [...base];
      // Dış katman: en iyi tek aday (varsa ve mevsim istiyorsa ya da puanı yüksekse)
      let best: Item[] = core;
      let bestEval = harmony(core, occasion, season);
      let bestTotal = core.reduce((a, i) => a + S(i), 0) + bestEval.score + (!shoe ? -3 : 0);
      if (outers.length) {
        for (const o of outers.slice(0, 5)) {
          const cand = [...core, o];
          const ev = harmony(cand, occasion, season);
          const total = cand.reduce((a, i) => a + S(i), 0) + ev.score + (!shoe ? -3 : 0) + (wantOuter ? 0.5 : -1);
          if (total > bestTotal) {
            best = cand;
            bestEval = ev;
            bestTotal = total;
          }
        }
      }
      // Aksesuar: en fazla 2, yalnızca toplamı artırıyorsa
      for (let k = 0; k < 2 && accs.length; k++) {
        let gain: { cand: Item[]; ev: ReturnType<typeof harmony>; total: number } | null = null;
        for (const a of accs) {
          if (best.includes(a) || best.some((i) => i.slot === "aksesuar" && i.category === a.category)) continue;
          const cand = [...best, a];
          const ev = harmony(cand, occasion, season);
          const total = cand.reduce((x, i) => x + S(i), 0) + ev.score + (!shoe ? -3 : 0) - 0.3 * (k + 1);
          if (total > bestTotal && (!gain || total > gain.total)) gain = { cand, ev, total };
        }
        if (!gain) break;
        best = gain.cand;
        bestEval = gain.ev;
        bestTotal = gain.total;
      }
      const sig = outfitSignature(best.map((i) => i.id));
      if (seen.has(sig) || exclude.has(sig)) continue;
      seen.add(sig);
      results.push({ items: best, score: bestTotal / best.length, reasons: bestEval.reasons, signature: sig });
    }
  }

  results.sort((a, b) => b.score - a.score);
  // Çeşitlilik: seçilenlerle en az 2 parça farklı olsun
  const picked: OutfitSuggestion[] = [];
  for (const r of results) {
    const ids = new Set(r.items.map((i) => i.id));
    const tooClose = picked.some((p) => p.items.filter((i) => ids.has(i.id)).length >= Math.min(p.items.length, r.items.length) - 1);
    if (tooClose) continue;
    picked.push(r);
    if (picked.length >= count) break;
  }
  // Yeterli çeşit yoksa kalanlarla doldur
  if (picked.length < count) for (const r of results) if (!picked.includes(r) && picked.length < count) picked.push(r);
  return picked.map((r) => ({ ...r, reasons: dedupe(r.reasons), items: orderItems(r.items) }));
}

const SLOT_ORDER: Slot[] = ["dis", "ust", "tek_parca", "alt", "ayakkabi", "aksesuar", "ic_giyim", "corap", "ev_giyim"];
export function orderItems(items: Item[]): Item[] {
  return [...items].sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
}
const dedupe = (xs: string[]) => Array.from(new Set(xs));

/** Kombin için gereken en az parça var mı? Yoksa eksik olanları döner. */
export function missingForOutfits(items: Item[]): Slot[] {
  const active = items.filter((i) => i.status === "aktif");
  const has = (s: Slot) => active.some((i) => i.slot === s);
  const missing: Slot[] = [];
  if (!has("tek_parca")) {
    if (!has("ust")) missing.push("ust");
    if (!has("alt")) missing.push("alt");
  }
  if (!has("ayakkabi")) missing.push("ayakkabi");
  return missing;
}
