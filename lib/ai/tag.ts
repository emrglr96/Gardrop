import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { CATEGORIES, CATEGORY_LABELS, COLORS, PATTERNS, SEASONS, SLOTS, type Slot } from "@/lib/constants";

export const TAG_MODEL = "claude-haiku-5-5";

const TagSchema = z.object({
  name: z.string().describe("Kısa Türkçe ad, örn. 'Lacivert chino', 'Beyaz oxford gömlek'"),
  slot: z.enum(SLOTS),
  category: z.string().describe("Slotun kategori listesinden biri"),
  color_main: z.enum(COLORS),
  color_secondary: z.enum(COLORS).nullable(),
  pattern: z.enum(PATTERNS),
  formality: z.number().int().min(1).max(4).describe("1 spor/ev, 2 günlük, 3 smart casual, 4 resmi"),
  seasons: z.array(z.enum(SEASONS)).min(1),
  warmth: z.number().int().min(1).max(3).describe("1 ince, 2 orta, 3 kalın"),
  brand: z.string().nullable().describe("Görünüyorsa marka, yoksa null"),
});
export type ItemTags = z.infer<typeof TagSchema>;

export function aiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

function categoryList(): string {
  return (Object.keys(CATEGORIES) as Slot[])
    .map((s) => `${s}: ${CATEGORIES[s].map((c) => `${c} (${CATEGORY_LABELS[c] ?? c})`).join(", ")}`)
    .join("\n");
}

/** Etiketleri sabit listelere zorlar; geçersiz alanlara güvenli varsayılan koyar. */
export function coerceTags(t: Partial<ItemTags>): ItemTags {
  const slot: Slot = (SLOTS as readonly string[]).includes(String(t.slot)) ? (t.slot as Slot) : "ust";
  const cats = CATEGORIES[slot];
  const category = cats.includes(String(t.category)) ? String(t.category) : cats[0];
  const col = (c: unknown) => ((COLORS as readonly string[]).includes(String(c)) ? (c as ItemTags["color_main"]) : null);
  const seasons = Array.isArray(t.seasons) ? t.seasons.filter((s) => (SEASONS as readonly string[]).includes(s)) : [];
  return {
    name: (t.name ?? "").toString().trim().slice(0, 60) || CATEGORY_LABELS[category] || category,
    slot,
    category,
    color_main: col(t.color_main) ?? "siyah",
    color_secondary: col(t.color_secondary),
    pattern: (PATTERNS as readonly string[]).includes(String(t.pattern)) ? (t.pattern as ItemTags["pattern"]) : "duz",
    formality: Math.min(4, Math.max(1, Math.round(Number(t.formality) || 2))),
    seasons: seasons.length ? seasons : [...SEASONS],
    warmth: Math.min(3, Math.max(1, Math.round(Number(t.warmth) || 2))),
    brand: t.brand ? String(t.brand).slice(0, 40) : null,
  };
}

/**
 * Fotoğraftan etiket üretir. Anahtar yoksa veya hata olursa null döner; kaydı asla engellemez.
 */
export async function tagItemPhoto(
  bytes: Uint8Array,
  mediaType: "image/webp" | "image/png" | "image/jpeg",
  timeoutMs = 25_000,
): Promise<ItemTags | null> {
  if (!aiConfigured()) return null;
  try {
    const client = new Anthropic({ timeout: timeoutMs, maxRetries: 1 });
    const response = await client.messages.parse({
      model: TAG_MODEL,
      max_tokens: 1024,
      output_config: { effort: "low", format: zodOutputFormat(TagSchema) },
      system:
        "Sen bir gardrop asistanısın. Verilen tek bir giysi/ayakkabı/aksesuar fotoğrafını etiketlersin. " +
        "Sadece şemadaki alanları doldur. Kategori, seçtiğin slotun listesinden olmalı:\n" +
        categoryList() +
        "\nRenkler: siyah, beyaz, gri, lacivert, mavi, bej, kahve, haki, yesil, bordo, kirmizi, sari, turuncu, mor, pembe. " +
        "Mevsimler: parçanın rahat giyilebileceği mevsimler (kalın kazak: sonbahar, kis; tişört: ilkbahar, yaz). " +
        "name alanı kısa ve Türkçe olsun (ana renk + kategori).",
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: Buffer.from(bytes).toString("base64") } },
            { type: "text", text: "Bu parçayı etiketle." },
          ],
        },
      ],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) return null;
    return coerceTags(response.parsed_output);
  } catch (e) {
    console.error("[ai-tag]", e instanceof Error ? e.message : e);
    return null;
  }
}
