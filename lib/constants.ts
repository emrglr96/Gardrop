// Sabit değer listeleri. AI etiketleme ve formlar bu listelere zorlanır.

export const SLOTS = [
  "ust",
  "alt",
  "dis",
  "ayakkabi",
  "aksesuar",
  "tek_parca",
  "ic_giyim",
  "corap",
  "ev_giyim",
] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_LABELS: Record<Slot, string> = {
  ust: "Üst",
  alt: "Alt",
  dis: "Dış",
  ayakkabi: "Ayakkabı",
  aksesuar: "Aksesuar",
  tek_parca: "Tek parça",
  ic_giyim: "İç giyim",
  corap: "Çorap",
  ev_giyim: "Ev / Pijama",
};

// Kombin motoruna giren slotlar. İç giyim, çorap ve ev giyimi takip edilir ama kombine girmez.
export const OUTFIT_SLOTS: Slot[] = ["ust", "alt", "dis", "ayakkabi", "aksesuar", "tek_parca"];

export const CATEGORIES: Record<Slot, string[]> = {
  ust: ["tisort", "gomlek", "polo", "kazak", "sweatshirt", "hirka", "atlet", "bluz"],
  alt: ["chino", "kot", "kumas_pantolon", "esofman", "sort", "etek"],
  dis: ["ceket", "blazer", "mont", "kaban", "yelek", "yagmurluk", "trenckot"],
  ayakkabi: ["sneaker", "bot", "klasik", "loafer", "sandalet", "terlik", "spor_ayakkabi"],
  aksesuar: ["kemer", "saat", "sapka", "atki", "canta", "gozluk", "kravat", "eldiven"],
  tek_parca: ["elbise", "tulum", "takim"],
  ic_giyim: ["boxer", "slip", "atlet_ic", "sutyen", "kulot", "termal"],
  corap: ["corap", "soket", "patik", "kulotlu_corap"],
  ev_giyim: ["pijama", "ev_sortu", "bornoz", "ev_tisortu", "sabahlik"],
};

export const CATEGORY_LABELS: Record<string, string> = {
  tisort: "Tişört", gomlek: "Gömlek", polo: "Polo", kazak: "Kazak", sweatshirt: "Sweatshirt",
  hirka: "Hırka", atlet: "Atlet", bluz: "Bluz",
  chino: "Chino", kot: "Kot", kumas_pantolon: "Kumaş pantolon", esofman: "Eşofman", sort: "Şort", etek: "Etek",
  ceket: "Ceket", blazer: "Blazer", mont: "Mont", kaban: "Kaban", yelek: "Yelek", yagmurluk: "Yağmurluk", trenckot: "Trençkot",
  sneaker: "Sneaker", bot: "Bot", klasik: "Klasik", loafer: "Loafer", sandalet: "Sandalet", terlik: "Terlik", spor_ayakkabi: "Spor ayakkabı",
  kemer: "Kemer", saat: "Saat", sapka: "Şapka", atki: "Atkı", canta: "Çanta", gozluk: "Gözlük", kravat: "Kravat", eldiven: "Eldiven",
  elbise: "Elbise", tulum: "Tulum", takim: "Takım",
  boxer: "Boxer", slip: "Slip", atlet_ic: "İç atlet", sutyen: "Sütyen", kulot: "Külot", termal: "Termal",
  corap: "Çorap", soket: "Soket", patik: "Patik", kulotlu_corap: "Külotlu çorap",
  pijama: "Pijama", ev_sortu: "Ev şortu", bornoz: "Bornoz", ev_tisortu: "Ev tişörtü", sabahlik: "Sabahlık",
};

export const COLORS = [
  "siyah", "beyaz", "gri", "lacivert", "mavi", "bej", "kahve", "haki",
  "yesil", "bordo", "kirmizi", "sari", "turuncu", "mor", "pembe",
] as const;
export type Color = (typeof COLORS)[number];

export const COLOR_LABELS: Record<Color, string> = {
  siyah: "Siyah", beyaz: "Beyaz", gri: "Gri", lacivert: "Lacivert", mavi: "Mavi", bej: "Bej",
  kahve: "Kahve", haki: "Haki", yesil: "Yeşil", bordo: "Bordo", kirmizi: "Kırmızı", sari: "Sarı",
  turuncu: "Turuncu", mor: "Mor", pembe: "Pembe",
};

// Arayüzde renk noktası için
export const COLOR_HEX: Record<Color, string> = {
  siyah: "#111111", beyaz: "#f5f5f5", gri: "#8a8a8a", lacivert: "#1f2a5a", mavi: "#3b7dd8", bej: "#d8c3a5",
  kahve: "#6b4a2b", haki: "#7a7a4a", yesil: "#2f8f4e", bordo: "#7a1f2e", kirmizi: "#d6303a", sari: "#e8c33a",
  turuncu: "#e8832a", mor: "#7a3fa8", pembe: "#e58bb0",
};

export const PATTERNS = ["duz", "cizgili", "kareli", "desenli"] as const;
export type Pattern = (typeof PATTERNS)[number];
export const PATTERN_LABELS: Record<Pattern, string> = {
  duz: "Düz", cizgili: "Çizgili", kareli: "Kareli", desenli: "Desenli",
};

export const FORMALITY_LABELS: Record<number, string> = {
  1: "Spor / ev", 2: "Günlük", 3: "Smart casual", 4: "Resmi",
};

export const SEASONS = ["ilkbahar", "yaz", "sonbahar", "kis"] as const;
export type Season = (typeof SEASONS)[number];
export const SEASON_LABELS: Record<Season, string> = {
  ilkbahar: "İlkbahar", yaz: "Yaz", sonbahar: "Sonbahar", kis: "Kış",
};

export const WARMTH_LABELS: Record<number, string> = { 1: "İnce", 2: "Orta", 3: "Kalın" };

export const OCCASIONS = ["gunluk", "is", "kafe", "aksam_yemegi", "sik", "parti", "spor"] as const;
export type Occasion = (typeof OCCASIONS)[number];
export const OCCASION_LABELS: Record<Occasion, string> = {
  gunluk: "Günlük",
  is: "İş",
  kafe: "Kafe",
  aksam_yemegi: "Akşam yemeği",
  sik: "Şık",
  parti: "Parti",
  spor: "Spor",
};

/** Ay numarasından mevsim (0 = Ocak). */
export function seasonForMonth(month: number): Season {
  if (month === 11 || month <= 1) return "kis";
  if (month <= 4) return "ilkbahar";
  if (month <= 7) return "yaz";
  return "sonbahar";
}

export const STATUSES = ["aktif", "arsiv", "wishlist"] as const;
export type Status = (typeof STATUSES)[number];

// Gardrop renkleri: chip ve kart vurgusu. Açık/koyu temada okunur tonlar.
export const WARDROBE_COLORS = ["tas", "yosun", "okyanus", "kum", "kiremit", "lavanta", "gece", "zeytin"] as const;
export type WardrobeColor = (typeof WARDROBE_COLORS)[number];
export const WARDROBE_COLOR_HEX: Record<WardrobeColor, string> = {
  tas: "#8a8f98",
  yosun: "#3f8f6b",
  okyanus: "#2f7fb8",
  kum: "#c9a56a",
  kiremit: "#c2553f",
  lavanta: "#8b6fc4",
  gece: "#2d3550",
  zeytin: "#7c8a3a",
};
export const WARDROBE_COLOR_LABELS: Record<WardrobeColor, string> = {
  tas: "Taş", yosun: "Yosun", okyanus: "Okyanus", kum: "Kum", kiremit: "Kiremit", lavanta: "Lavanta", gece: "Gece", zeytin: "Zeytin",
};

export const GENDERS = ["kadin", "erkek"] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABELS: Record<Gender, string> = { kadin: "Kadın", erkek: "Erkek" };

/** Gardrop türü: kartta ve gardrop sayfasında gösterilen gerçek fotoğrafı belirler (public/wardrobes/<tür>.webp). */
export const WARDROBE_KINDS = ["dolap", "ayakkabilik", "cekmece", "aksesuar", "canta"] as const;
export type WardrobeKind = (typeof WARDROBE_KINDS)[number];
export const WARDROBE_KIND_LABELS: Record<WardrobeKind, string> = {
  dolap: "Dolap",
  ayakkabilik: "Ayakkabılık",
  cekmece: "Çekmece",
  aksesuar: "Aksesuar",
  canta: "Çanta",
};
export function wardrobeKindImage(kind: WardrobeKind): string {
  return `/wardrobes/${kind}.webp`;
}
/** Ad yazılınca türü tahmin eder (kullanıcı sonradan değiştirebilir). */
export function guessWardrobeKind(name: string): WardrobeKind {
  const n = name.toLocaleLowerCase("tr");
  if (/ayakkab|bot|terlik|spor ayakk/.test(n)) return "ayakkabilik";
  if (/çanta|canta|valiz/.test(n)) return "canta";
  if (/kravat|aksesuar|takı|taki|saat|kemer|şapka|sapka|gözlük|gozluk|atkı|atki|eşarp|esarp/.test(n)) return "aksesuar";
  if (/çekmece|cekmece|iç çamaşır|ic camasir|çorap|corap|pijama|ev giyim|mayo|bikini/.test(n)) return "cekmece";
  return "dolap";
}

export const DEFAULT_WARDROBES: Record<Gender, { name: string; color: WardrobeColor; kind: WardrobeKind }[]> = {
  kadin: [
    { name: "Gardrop", color: "lavanta", kind: "dolap" },
    { name: "Ayakkabılık", color: "kum", kind: "ayakkabilik" },
    { name: "İç çamaşırı çekmecesi", color: "kiremit", kind: "cekmece" },
    { name: "Çanta ve aksesuar", color: "okyanus", kind: "canta" },
  ],
  erkek: [
    { name: "Gardrop", color: "okyanus", kind: "dolap" },
    { name: "Ayakkabılık", color: "kum", kind: "ayakkabilik" },
    { name: "İç çamaşırı ve çorap çekmecesi", color: "tas", kind: "cekmece" },
    { name: "Kravat ve aksesuar çekmecesi", color: "gece", kind: "aksesuar" },
  ],
};

/** Bugünün tarihine göre mevsim (kuzey yarımküre). */
export function seasonForDate(d: Date = new Date()): Season {
  const m = d.getMonth() + 1;
  if (m >= 3 && m <= 5) return "ilkbahar";
  if (m >= 6 && m <= 8) return "yaz";
  if (m >= 9 && m <= 11) return "sonbahar";
  return "kis";
}
