import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getOutfit } from "@/lib/data/outfits";
import { PageHeader } from "@/components/page-header";
import { OutfitStrip } from "@/components/outfit-strip";
import { ConfirmButton } from "@/components/confirm-button";
import { IconTrash } from "@/components/icons";
import { CATEGORY_LABELS, COLOR_LABELS, OCCASIONS, OCCASION_LABELS, SLOT_LABELS } from "@/lib/constants";
import { formatDate, toISODate } from "@/lib/format";
import { deleteOutfitAction, favoriteOutfitAction, renameOutfitAction, wearOutfitAction } from "../actions";

export default async function KombinDetayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ yeni?: string; kaydedildi?: string; giyildi?: string }>;
}) {
  const user = await requireUser();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const o = await getOutfit(user.id, id);
  if (!o) notFound();
  const title = o.name ?? "Kombin";

  return (
    <>
      <PageHeader title={`${o.favorite ? "★ " : ""}${title}`} subtitle={`${o.items.length} parça · ${o.wear_count} giyim`} back="/kombin" />
      <div className="flex flex-col gap-4 p-4">
        {sp.yeni && <p className="card border-accent/40 bg-accent/5 text-sm">Kombin kaydedildi. İstersen ad ver.</p>}
        {sp.kaydedildi && <p className="card border-accent/40 bg-accent/5 text-sm">Kaydedildi.</p>}
        {sp.giyildi && <p className="card border-accent/40 bg-accent/5 text-sm">Günlüğe yazıldı.</p>}

        <section className="card">
          <OutfitStrip items={o.items} />
          <ul className="mt-2 divide-y divide-border text-sm">
            {o.items.map((i) => (
              <li key={i.id} className="flex items-center justify-between py-2">
                <Link href={`/parca/${i.id}`} className="truncate font-medium">
                  {i.name ?? CATEGORY_LABELS[i.category]}
                </Link>
                <span className="shrink-0 text-xs text-muted">
                  {SLOT_LABELS[i.slot]} · {COLOR_LABELS[i.color_main]}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card flex flex-col gap-3">
          <h2 className="font-semibold">Bugün giydim</h2>
          <form action={wearOutfitAction} className="flex flex-col gap-2">
            <input type="hidden" name="id" value={o.id} />
            <input type="hidden" name="back" value={`/kombin/${o.id}`} />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" name="date" defaultValue={toISODate()} className="input" />
              <select name="occasion" className="input" defaultValue="">
                <option value="">Ortam seç</option>
                {OCCASIONS.map((x) => (
                  <option key={x} value={x}>
                    {OCCASION_LABELS[x]}
                  </option>
                ))}
              </select>
            </div>
            <button className="btn-primary">Günlüğe yaz</button>
          </form>
          <Link href={`/gunluk/yeni?kombin=${o.id}`} className="btn-secondary">
            Fotoğraflı kayıt (fit check)
          </Link>
          {o.last_worn && <p className="text-xs text-muted">Son giyim {formatDate(o.last_worn)}</p>}
        </section>

        <section className="card">
          <form action={renameOutfitAction} className="flex gap-2">
            <input type="hidden" name="id" value={o.id} />
            <input name="name" defaultValue={o.name ?? ""} placeholder="Kombine ad ver (örn. Pazartesi ofis)" className="input flex-1" maxLength={60} />
            <button className="btn-secondary shrink-0 px-4">Kaydet</button>
          </form>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <form action={favoriteOutfitAction}>
            <input type="hidden" name="id" value={o.id} />
            <input type="hidden" name="back" value={`/kombin/${o.id}`} />
            <button className="btn-secondary w-full">{o.favorite ? "★ Favoriden çıkar" : "☆ Favori yap"}</button>
          </form>
          <form action={deleteOutfitAction}>
            <input type="hidden" name="id" value={o.id} />
            <ConfirmButton message="Bu kombin silinsin mi? Parçalar silinmez." className="btn-danger w-full">
              <IconTrash size={20} /> Sil
            </ConfirmButton>
          </form>
        </div>
      </div>
    </>
  );
}
