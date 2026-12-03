import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/data/items";
import { PageHeader } from "@/components/page-header";
import { IconSparkle } from "@/components/icons";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  COLORS,
  COLOR_LABELS,
  FORMALITY_LABELS,
  OCCASIONS,
  OCCASION_LABELS,
  OUTFIT_SLOTS,
  SEASONS,
  SEASON_LABELS,
  SLOT_LABELS,
  WARMTH_LABELS,
  seasonForMonth,
  type Color,
  type Occasion,
  type Season,
  type Slot,
} from "@/lib/constants";
import { missingForOutfits } from "@/lib/outfit/engine";
import { purchaseImpact, suggestPurchases, type Candidate } from "@/lib/outfit/shopping";
import { formatMoney } from "@/lib/format";

export const metadata = { title: "Alışveriş" };

type SP = { durum?: string; mevsim?: string; kategori?: string; renk?: string; resmiyet?: string; kalinlik?: string; fiyat?: string };

const slotOf = (category: string): Slot | null => (OUTFIT_SLOTS.find((s) => CATEGORIES[s].includes(category)) ?? null);

export default async function AlisverisPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const occasion: Occasion = OCCASIONS.includes(sp.durum as Occasion) ? (sp.durum as Occasion) : "gunluk";
  const season: Season = SEASONS.includes(sp.mevsim as Season) ? (sp.mevsim as Season) : seasonForMonth(new Date().getMonth());
  const items = await listItems(user.id, { status: "aktif" });
  const missing = missingForOutfits(items);
  const q = (o: Occasion, s: Season) => `/alisveris?durum=${o}&mevsim=${s}`;

  const suggestions = items.length ? suggestPurchases(items, occasion, season, 5, user.gender) : [];

  // "Bu parçayı alsam" hesabı
  const category = sp.kategori && slotOf(sp.kategori) ? sp.kategori : null;
  let candidate: Candidate | null = null;
  let impacts: ReturnType<typeof purchaseImpact> = [];
  if (category) {
    const price = Number(String(sp.fiyat ?? "").replace(",", "."));
    candidate = {
      slot: slotOf(category)!,
      category,
      color_main: COLORS.includes(sp.renk as Color) ? (sp.renk as Color) : "siyah",
      formality: Math.min(4, Math.max(1, Number(sp.resmiyet) || 2)),
      warmth: Math.min(3, Math.max(1, Number(sp.kalinlik) || 2)),
      seasons: [season],
      price: Number.isFinite(price) && price > 0 ? price : null,
    };
    impacts = purchaseImpact(items, candidate, season);
  }
  const totalOpened = impacts.reduce((a, i) => a + i.opened, 0);

  return (
    <>
      <PageHeader title="Alışveriş" subtitle="Ne alırsam kaç kombin açılır?" />
      <div className="flex flex-col gap-4 p-4">
        <section className="card flex flex-col gap-3">
          <h2 className="font-semibold">Ne alsam?</h2>
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted">Nereye?</p>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4">
              {OCCASIONS.map((o) => (
                <Link key={o} href={q(o, season)} className={`chip ${occasion === o ? "chip-active" : ""}`} scroll={false}>
                  {OCCASION_LABELS[o]}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted">Mevsim</p>
            <div className="flex gap-2">
              {SEASONS.map((s) => (
                <Link key={s} href={q(occasion, s)} className={`chip ${season === s ? "chip-active" : ""}`} scroll={false}>
                  {SEASON_LABELS[s]}
                </Link>
              ))}
            </div>
          </div>
          {items.length === 0 ? (
            <p className="text-sm text-muted">
              Önce birkaç parça ekle; hangi alımın en çok kombin açacağını burada görürsün.{" "}
              <Link href="/parca/yeni" className="underline">
                Parça ekle
              </Link>
            </p>
          ) : suggestions.length === 0 ? (
            <p className="text-sm text-muted">
              {missing.length > 0
                ? `Kombin için önce ${missing.map((m) => SLOT_LABELS[m].toLocaleLowerCase("tr")).join(", ")} gerekiyor; aşağıdan tek tek dene.`
                : "Bu ortam ve mevsim için tek bir alımla açılan yeni kombin bulunamadı. Parçaların mevsim ve resmiyet etiketlerini kontrol et."}
            </p>
          ) : (
            <ol className="divide-y divide-border">
              {suggestions.map((s, i) => (
                <li key={s.label} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-semibold">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{s.label}</p>
                    <p className="text-xs text-muted">
                      {SLOT_LABELS[s.candidate.slot]} · {FORMALITY_LABELS[s.candidate.formality]}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-accent/10 px-3 py-1 text-sm font-semibold text-accent">+{s.opened} kombin</span>
                </li>
              ))}
            </ol>
          )}
          <p className="text-xs text-muted">
            Sayı: o parçayla, {OCCASION_LABELS[occasion].toLocaleLowerCase("tr")} için {SEASON_LABELS[season].toLocaleLowerCase("tr")} mevsiminde giyilebilir yeni kombin adedi.
          </p>
        </section>

        <section className="card flex flex-col gap-3">
          <h2 className="font-semibold">Bu parçayı alsam?</h2>
          <form method="get" action="/alisveris" className="flex flex-col gap-3">
            <input type="hidden" name="durum" value={occasion} />
            <input type="hidden" name="mevsim" value={season} />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Parça</span>
              <select name="kategori" defaultValue={category ?? ""} className="input" required>
                <option value="">Seç</option>
                {OUTFIT_SLOTS.map((s) => (
                  <optgroup key={s} label={SLOT_LABELS[s]}>
                    {CATEGORIES[s].map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_LABELS[c] ?? c}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Renk</span>
                <select name="renk" defaultValue={candidate?.color_main ?? "siyah"} className="input">
                  {COLORS.map((c) => (
                    <option key={c} value={c}>
                      {COLOR_LABELS[c]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Fiyat (₺)</span>
                <input name="fiyat" defaultValue={candidate?.price ?? ""} inputMode="decimal" className="input" placeholder="isteğe bağlı" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Resmiyet</span>
                <select name="resmiyet" defaultValue={candidate?.formality ?? 2} className="input">
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {FORMALITY_LABELS[n]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Kalınlık</span>
                <select name="kalinlik" defaultValue={candidate?.warmth ?? 2} className="input">
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {WARMTH_LABELS[n]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button className="btn-primary">
              <IconSparkle size={20} /> Hesapla
            </button>
          </form>

          {candidate && (
            <div className="rounded-2xl bg-surface-2 p-3">
              <p className="mb-2 text-sm">
                <b>
                  {COLOR_LABELS[candidate.color_main]} {CATEGORY_LABELS[candidate.category]}
                </b>{" "}
                {SEASON_LABELS[season].toLocaleLowerCase("tr")} için toplam <b>{totalOpened}</b> yeni kombin açar.
                {candidate.price != null && totalOpened > 0 && (
                  <>
                    {" "}
                    Her kombini bir kez giysen giyim başı <b>{formatMoney(candidate.price / totalOpened)}</b>.
                  </>
                )}
              </p>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                {impacts.map((i) => (
                  <li key={i.occasion} className="flex justify-between">
                    <span className="text-muted">{OCCASION_LABELS[i.occasion]}</span>
                    <span>
                      <b>+{i.opened}</b> <span className="text-xs text-muted">({i.existing} var)</span>
                    </span>
                  </li>
                ))}
              </ul>
              {totalOpened === 0 && <p className="mt-2 text-xs text-muted">Hiç kombin açmıyor: ya uyumlu parça yok ya da bu mevsim/ortam için fazla resmi ya da fazla spor.</p>}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
