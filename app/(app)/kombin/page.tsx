import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/data/items";
import { listOutfits, listSignatures, recentWearCounts } from "@/lib/data/outfits";
import { PageHeader } from "@/components/page-header";
import { OutfitStrip } from "@/components/outfit-strip";
import { ConfirmButton } from "@/components/confirm-button";
import { IconCheck, IconSparkle, IconTrash } from "@/components/icons";
import { OCCASIONS, OCCASION_LABELS, SEASONS, SEASON_LABELS, SLOT_LABELS, seasonForMonth, type Occasion, type Season } from "@/lib/constants";
import { missingForOutfits, suggestOutfits } from "@/lib/outfit/engine";
import { formatDate } from "@/lib/format";
import { deleteOutfitAction, favoriteOutfitAction, saveOutfitAction, wearOutfitAction } from "./actions";

export const metadata = { title: "Kombin" };

type SP = { durum?: string; mevsim?: string; tohum?: string; hata?: string; giyildi?: string };

export default async function KombinPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const occasion: Occasion = OCCASIONS.includes(sp.durum as Occasion) ? (sp.durum as Occasion) : "gunluk";
  const season: Season = SEASONS.includes(sp.mevsim as Season) ? (sp.mevsim as Season) : seasonForMonth(new Date().getMonth());
  const seed = Math.max(1, Number(sp.tohum) || 1);
  const wantSuggest = Boolean(sp.durum);

  const [items, outfits] = await Promise.all([listItems(user.id, { status: "aktif" }), listOutfits(user.id)]);
  const missing = missingForOutfits(items);
  let suggestions: ReturnType<typeof suggestOutfits> = [];
  if (wantSuggest && missing.length === 0) {
    const [recent, sigs] = await Promise.all([recentWearCounts(user.id), listSignatures(user.id)]);
    suggestions = suggestOutfits(items, occasion, season, { count: 5, seed, recentWears: recent, excludeSignatures: sigs });
  }
  const q = (o: Occasion, s: Season, t: number) => `/kombin?durum=${o}&mevsim=${s}&tohum=${t}`;
  const here = q(occasion, season, seed);

  return (
    <>
      <PageHeader title="Kombin" subtitle={outfits.length ? `${outfits.length} kayıtlı kombin` : undefined} />
      <div className="flex flex-col gap-4 p-4">
        {sp.hata && <p className="card text-sm text-danger">{sp.hata}</p>}
        {sp.giyildi && <p className="card border-accent/40 bg-accent/5 text-sm">Günlüğe yazıldı.</p>}

        <section className="card flex flex-col gap-3">
          <h2 className="font-semibold">Kombin oluştur</h2>
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted">Nereye?</p>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4">
              {OCCASIONS.map((o) => (
                <Link key={o} href={q(o, season, seed)} className={`chip ${wantSuggest && occasion === o ? "chip-active" : ""}`} scroll={false}>
                  {OCCASION_LABELS[o]}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted">Mevsim</p>
            <div className="flex gap-2">
              {SEASONS.map((s) => (
                <Link key={s} href={q(occasion, s, seed)} className={`chip ${season === s ? "chip-active" : ""}`} scroll={false}>
                  {SEASON_LABELS[s]}
                </Link>
              ))}
            </div>
          </div>
          {missing.length > 0 ? (
            <div className="rounded-2xl bg-surface-2 p-3 text-sm">
              <p>
                Kombin için en az bir üst, bir alt (ya da tek parça) ve bir ayakkabı gerekir. Eksik:{" "}
                <b>{missing.map((m) => SLOT_LABELS[m]).join(", ")}</b>.
              </p>
              <Link href="/parca/yeni" className="btn-primary mt-3 w-full">
                Parça ekle
              </Link>
            </div>
          ) : (
            <Link href={q(occasion, season, wantSuggest ? seed + 1 : seed)} className="btn-primary w-full">
              <IconSparkle size={20} /> {wantSuggest ? "Başka öner" : "Kombin öner"}
            </Link>
          )}
        </section>

        {wantSuggest && missing.length === 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="px-1 font-semibold">
              {OCCASION_LABELS[occasion]} · {SEASON_LABELS[season]} için öneriler
            </h2>
            {suggestions.length === 0 && (
              <p className="card text-sm text-muted">Bu ortam ve mevsim için uygun kombin bulunamadı. Parçaların mevsim ve resmiyet etiketlerini kontrol et ya da başka bir ortam seç.</p>
            )}
            {suggestions.map((s, idx) => (
              <article key={s.signature} className="card flex flex-col gap-3">
                <OutfitStrip items={s.items} />
                {s.reasons.length > 0 && <p className="text-xs text-muted">{s.reasons.join(" · ")}</p>}
                <form action={saveOutfitAction} className="flex gap-2">
                  <input type="hidden" name="ids" value={s.items.map((i) => i.id).join("|")} />
                  <input type="hidden" name="back" value={here} />
                  <button className="btn-primary flex-1 py-2.5 text-sm">
                    <IconCheck size={18} /> Kaydet
                  </button>
                  <span className="flex items-center px-2 text-xs text-muted">#{idx + 1}</span>
                </form>
              </article>
            ))}
          </section>
        )}

        <section className="flex flex-col gap-3">
          <h2 className="px-1 font-semibold">Kayıtlı kombinler</h2>
          {outfits.length === 0 && <p className="card text-sm text-muted">Henüz kayıtlı kombin yok. Yukarıdan öneri al ve beğendiğini kaydet.</p>}
          {outfits.map((o) => (
            <article key={o.id} className="card flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Link href={`/kombin/${o.id}`} className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {o.favorite && "★ "}
                    {o.name ?? "Kombin"}
                  </p>
                  <p className="text-xs text-muted">
                    {o.items.length} parça · {o.wear_count} giyim{o.last_worn && ` · son ${formatDate(o.last_worn)}`}
                  </p>
                </Link>
                <form action={favoriteOutfitAction}>
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="back" value="/kombin" />
                  <button className="btn-secondary px-3 py-2 text-sm" aria-label={o.favorite ? "Favoriden çıkar" : "Favori yap"}>
                    {o.favorite ? "★" : "☆"}
                  </button>
                </form>
              </div>
              <Link href={`/kombin/${o.id}`}>
                <OutfitStrip items={o.items} size="sm" link={false} />
              </Link>
              <div className="flex gap-2">
                <form action={wearOutfitAction} className="flex-1">
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="back" value="/kombin" />
                  <button className="btn-secondary w-full py-2.5 text-sm">Bugün giydim</button>
                </form>
                <form action={deleteOutfitAction}>
                  <input type="hidden" name="id" value={o.id} />
                  <ConfirmButton message="Bu kombin silinsin mi? Parçalar silinmez." className="btn-danger px-3 py-2.5 text-sm" aria-label="Sil">
                    <IconTrash size={18} />
                  </ConfirmButton>
                </form>
              </div>
            </article>
          ))}
        </section>
      </div>
    </>
  );
}
