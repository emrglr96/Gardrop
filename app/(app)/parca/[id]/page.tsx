import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getItem, itemStats } from "@/lib/data/items";
import { listOutfitsForItem } from "@/lib/data/outfits";
import { OutfitStrip } from "@/components/outfit-strip";
import { listWardrobes } from "@/lib/data/wardrobes";
import { PageHeader } from "@/components/page-header";
import { ItemForm } from "@/components/item-form";
import { ConfirmButton } from "@/components/confirm-button";
import { IconArchive, IconTrash } from "@/components/icons";
import { formatDate, formatMoney } from "@/lib/format";
import { CATEGORY_LABELS, COLOR_HEX, COLOR_LABELS, FORMALITY_LABELS, PATTERN_LABELS, SEASON_LABELS, SLOT_LABELS } from "@/lib/constants";
import { deleteItemAction, toggleArchiveAction, updateItemAction } from "../actions";

export default async function ParcaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ yeni?: string; kaydedildi?: string }>;
}) {
  const user = await requireUser();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const item = await getItem(user.id, id);
  if (!item) notFound();
  const [wardrobes, stats, outfits] = await Promise.all([listWardrobes(user.id), itemStats(user.id, id), listOutfitsForItem(user.id, id)]);
  const wardrobe = wardrobes.find((w) => w.id === item.wardrobe_id);
  const cpw = item.price != null && stats.wear_count > 0 ? item.price / stats.wear_count : null;

  return (
    <>
      <PageHeader title={item.name ?? CATEGORY_LABELS[item.category]} subtitle={wardrobe?.name} back={`/gardrop/${item.wardrobe_id}`} />
      <div className="flex flex-col gap-4 p-4">
        {sp.yeni && (
          <p className="card border-accent/40 bg-accent/5 text-sm">
            Parça kaydedildi. Etiketler otomatik dolduruldu; yanlış olanı aşağıdan düzelt.
          </p>
        )}
        {sp.kaydedildi && <p className="card border-accent/40 bg-accent/5 text-sm">Kaydedildi.</p>}
        {item.status === "arsiv" && <p className="card text-sm text-muted">Bu parça arşivde. Kombinlere girmez.</p>}

        <div className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-3xl bg-surface-2 ring-1 ring-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/foto/${item.photo_path}`} alt={item.name ?? ""} className="h-full w-full object-contain" />
        </div>

        <div className="flex flex-wrap gap-2 text-sm">
          <span className="chip">{SLOT_LABELS[item.slot]} · {CATEGORY_LABELS[item.category] ?? item.category}</span>
          <span className="chip">
            <span className="h-3 w-3 rounded-full ring-1 ring-border" style={{ background: COLOR_HEX[item.color_main] }} />
            {COLOR_LABELS[item.color_main]}
            {item.color_secondary && ` / ${COLOR_LABELS[item.color_secondary]}`}
          </span>
          <span className="chip">{PATTERN_LABELS[item.pattern]}</span>
          <span className="chip">{FORMALITY_LABELS[item.formality]}</span>
          <span className="chip">{item.seasons.map((s) => SEASON_LABELS[s]).join(", ")}</span>
        </div>

        <section className="card grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-2xl font-semibold">{stats.wear_count}</p>
            <p className="text-xs text-muted">giyim</p>
          </div>
          <div>
            <p className="text-2xl font-semibold">{stats.last_worn ? formatDate(stats.last_worn) : "—"}</p>
            <p className="text-xs text-muted">son giyim</p>
          </div>
          <div>
            <p className="text-2xl font-semibold">{cpw != null ? formatMoney(cpw) : item.price != null ? formatMoney(item.price) : "—"}</p>
            <p className="text-xs text-muted">{cpw != null ? "giyim başı" : "fiyat"}</p>
          </div>
        </section>

        <section className="card">
          <h2 className="mb-3 font-semibold">Etiketler</h2>
          <ItemForm item={item} wardrobes={wardrobes} action={updateItemAction} />
        </section>

        <section className="card">
          <h2 className="mb-2 font-semibold">Kombinler</h2>
          {outfits.length === 0 ? (
            <p className="text-sm text-muted">
              Henüz bir kombinde yer almıyor.{" "}
              <Link href="/kombin" className="underline">
                Kombin öner
              </Link>
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {outfits.map((o) => (
                <li key={o.id}>
                  <Link href={`/kombin/${o.id}`} className="block">
                    <p className="mb-1 text-sm font-medium">
                      {o.favorite && "★ "}
                      {o.name ?? "Kombin"} <span className="text-xs text-muted">· {o.wear_count} giyim</span>
                    </p>
                    <OutfitStrip items={o.items} size="sm" link={false} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="grid grid-cols-2 gap-3">
          <form action={toggleArchiveAction}>
            <input type="hidden" name="id" value={item.id} />
            <button className="btn-secondary w-full">
              <IconArchive size={20} /> {item.status === "arsiv" ? "Arşivden çıkar" : "Arşivle"}
            </button>
          </form>
          <form action={deleteItemAction}>
            <input type="hidden" name="id" value={item.id} />
            <ConfirmButton message="Bu parça ve fotoğrafı kalıcı olarak silinsin mi?" className="btn-danger w-full">
              <IconTrash size={20} /> Sil
            </ConfirmButton>
          </form>
        </div>
        <p className="text-center text-xs text-muted">
          Eklendi {formatDate(item.created_at)}
          {" · "}
          <Link href={`/parca/yeni?gardrop=${item.wardrobe_id}`} className="underline">
            Yeni parça ekle
          </Link>
        </p>
      </div>
    </>
  );
}
