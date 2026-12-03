import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getWear } from "@/lib/data/wears";
import { listOutfits } from "@/lib/data/outfits";
import { PageHeader } from "@/components/page-header";
import { OutfitStrip } from "@/components/outfit-strip";
import { ConfirmButton } from "@/components/confirm-button";
import { FitPhotoReplace } from "@/components/fit-photo-replace";
import { IconTrash } from "@/components/icons";
import { OCCASIONS, OCCASION_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { deleteWearAction, updateWearAction } from "../actions";

export default async function GunlukDetayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ yeni?: string; kaydedildi?: string }>;
}) {
  const user = await requireUser();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const w = await getWear(user.id, id);
  if (!w) notFound();
  const outfits = await listOutfits(user.id);

  return (
    <>
      <PageHeader title={formatDate(w.worn_on)} subtitle={w.outfit_name ?? (w.items.length ? "Kombin" : "Kombinsiz kayıt")} back={`/gunluk?ay=${w.worn_on.slice(0, 7)}`} />
      <div className="flex flex-col gap-4 p-4">
        {sp.yeni && <p className="card border-accent/40 bg-accent/5 text-sm">Günlüğe yazıldı.</p>}
        {sp.kaydedildi && <p className="card border-accent/40 bg-accent/5 text-sm">Kaydedildi.</p>}

        {w.photo_path ? (
          <div className="overflow-hidden rounded-3xl bg-surface-2 ring-1 ring-border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/foto/${w.photo_path}`} alt="" className="max-h-[70vh] w-full object-contain" />
          </div>
        ) : null}
        <FitPhotoReplace wearId={w.id} hasPhoto={Boolean(w.photo_path)} />

        {w.items.length > 0 && (
          <section className="card">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold">{w.outfit_name ?? "Kombin"}</h2>
              {w.outfit_id && (
                <Link href={`/kombin/${w.outfit_id}`} className="text-sm underline">
                  Kombine git
                </Link>
              )}
            </div>
            <OutfitStrip items={w.items} />
          </section>
        )}

        <section className="card">
          <h2 className="mb-3 font-semibold">Kayıt</h2>
          <form action={updateWearAction} className="flex flex-col gap-3">
            <input type="hidden" name="id" value={w.id} />
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Tarih</span>
                <input type="date" name="worn_on" defaultValue={w.worn_on} className="input" required />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Ortam</span>
                <select name="occasion" defaultValue={w.occasion ?? ""} className="input">
                  <option value="">Seç</option>
                  {OCCASIONS.map((o) => (
                    <option key={o} value={o}>
                      {OCCASION_LABELS[o]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Kombin</span>
              <select name="outfit_id" defaultValue={w.outfit_id ?? ""} className="input">
                <option value="">Kombin yok</option>
                {outfits.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.favorite ? "★ " : ""}
                    {o.name ?? `Kombin (${o.items.length} parça)`}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Puan</span>
              <select name="rating" defaultValue={w.rating ?? ""} className="input">
                <option value="">Puan yok</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {"★".repeat(n)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Not</span>
              <textarea name="note" defaultValue={w.note ?? ""} className="input min-h-20" maxLength={300} />
            </label>
            <button className="btn-primary">Kaydet</button>
          </form>
        </section>

        <form action={deleteWearAction}>
          <input type="hidden" name="id" value={w.id} />
          <ConfirmButton message="Bu günlük kaydı ve fotoğrafı silinsin mi?" className="btn-danger w-full">
            <IconTrash size={20} /> Kaydı sil
          </ConfirmButton>
        </form>
      </div>
    </>
  );
}
