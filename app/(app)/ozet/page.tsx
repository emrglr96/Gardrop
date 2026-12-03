import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { itemsWithWear } from "@/lib/data/stats";
import { overview } from "@/lib/data/stats";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { CATEGORY_LABELS, COLOR_HEX, COLOR_LABELS, OUTFIT_SLOTS, SLOT_LABELS, type Color } from "@/lib/constants";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata = { title: "Özet" };

export default async function OzetPage() {
  const user = await requireUser();
  const [items, ov] = await Promise.all([itemsWithWear(user.id), overview(user.id)]);
  if (items.length === 0) {
    return (
      <>
        <PageHeader title="Özet" />
        <EmptyState icon="chart" title="Henüz veri yok" text="Parça ekledikçe ve günlüğe yazdıkça burada sayılar oluşur." action={{ href: "/parca/yeni", label: "Parça ekle" }} />
      </>
    );
  }
  const total = items.length;
  const value = items.reduce((a, i) => a + (i.price ?? 0), 0);
  const priced = items.filter((i) => i.price != null).length;
  const bySlot = OUTFIT_SLOTS.concat(["ic_giyim", "corap", "ev_giyim"]).map((s) => ({ slot: s, n: items.filter((i) => i.slot === s).length })).filter((x) => x.n > 0);
  const colorCount = new Map<Color, number>();
  for (const i of items) colorCount.set(i.color_main, (colorCount.get(i.color_main) ?? 0) + 1);
  const colors = Array.from(colorCount.entries()).sort((a, b) => b[1] - a[1]);
  const mostWorn = [...items].filter((i) => i.wear_count > 0).sort((a, b) => b.wear_count - a.wear_count).slice(0, 5);
  const neverWorn = items.filter((i) => i.wear_count === 0 && OUTFIT_SLOTS.includes(i.slot));
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 90);
  const stale = items.filter((i) => i.wear_count > 0 && i.last_worn && new Date(i.last_worn) < cutoff && OUTFIT_SLOTS.includes(i.slot));
  const cpw = items
    .filter((i) => i.price != null && i.wear_count > 0)
    .map((i) => ({ ...i, cpw: i.price! / i.wear_count }))
    .sort((a, b) => a.cpw - b.cpw);
  const worstCpw = [...cpw].reverse().slice(0, 3);
  const name = (i: { name: string | null; category: string }) => i.name ?? CATEGORY_LABELS[i.category] ?? i.category;

  return (
    <>
      <PageHeader title="Özet" subtitle={`${total} parça · ${ov.outfits} kombin · ${ov.wears_total} giyim`} />
      <div className="flex flex-col gap-4 p-4">
        <section className="grid grid-cols-3 gap-2">
          <div className="card py-3 text-center">
            <p className="text-2xl font-semibold">{total}</p>
            <p className="text-xs text-muted">parça</p>
          </div>
          <div className="card py-3 text-center">
            <p className="text-2xl font-semibold">{ov.wears_30}</p>
            <p className="text-xs text-muted">giyim / 30 gün</p>
          </div>
          <div className="card py-3 text-center">
            <p className="truncate text-2xl font-semibold">{priced ? formatMoney(value) : "—"}</p>
            <p className="text-xs text-muted">{priced ? `değer (${priced} fiyatlı)` : "fiyat girilmedi"}</p>
          </div>
        </section>

        <section className="card">
          <h2 className="mb-2 font-semibold">Türe göre</h2>
          <ul className="flex flex-col gap-1.5">
            {bySlot.map((x) => (
              <li key={x.slot} className="flex items-center gap-2 text-sm">
                <span className="w-24 shrink-0 text-muted">{SLOT_LABELS[x.slot]}</span>
                <span className="h-2 rounded-full bg-accent" style={{ width: `${Math.max(4, (x.n / total) * 100)}%` }} />
                <span className="w-6 text-right">{x.n}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2 className="mb-2 font-semibold">Renkler</h2>
          <div className="mb-2 flex h-3 overflow-hidden rounded-full">
            {colors.map(([c, n]) => (
              <span key={c} style={{ width: `${(n / total) * 100}%`, background: COLOR_HEX[c] }} title={`${COLOR_LABELS[c]} ${n}`} />
            ))}
          </div>
          <p className="text-xs text-muted">
            {colors.slice(0, 5).map(([c, n]) => `${COLOR_LABELS[c]} ${n}`).join(" · ")}
            {colors.length > 5 && ` · +${colors.length - 5} renk`}
          </p>
        </section>

        <section className="card">
          <h2 className="mb-2 font-semibold">En çok giyilenler</h2>
          {mostWorn.length === 0 ? (
            <p className="text-sm text-muted">
              Henüz giyim kaydı yok.{" "}
              <Link href="/gunluk/yeni" className="underline">
                Günlüğe yaz
              </Link>
            </p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {mostWorn.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/foto/${i.thumb_path}`} alt="" className="h-10 w-10 rounded-lg bg-surface-2 object-cover" />
                  <Link href={`/parca/${i.id}`} className="min-w-0 flex-1 truncate">
                    {name(i)}
                  </Link>
                  <span className="shrink-0 text-muted">
                    {i.wear_count} giyim{i.price != null ? ` · ${formatMoney(i.price / i.wear_count)}/giyim` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {worstCpw.length > 0 && (
          <section className="card">
            <h2 className="mb-1 font-semibold">Giyim başı en pahalı</h2>
            <p className="mb-2 text-xs text-muted">Fiyat ÷ giyim sayısı. Daha çok giyince düşer.</p>
            <ul className="divide-y divide-border text-sm">
              {worstCpw.map((i) => (
                <li key={i.id} className="flex items-center justify-between py-2">
                  <Link href={`/parca/${i.id}`} className="truncate">
                    {name(i)}
                  </Link>
                  <span className="shrink-0 text-muted">
                    {formatMoney(i.cpw)} · {i.wear_count} giyim
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {(neverWorn.length > 0 || stale.length > 0) && (
          <section className="card">
            <h2 className="mb-1 font-semibold">Unutulanlar</h2>
            <p className="mb-2 text-xs text-muted">
              {neverWorn.length} parça hiç giyilmemiş{stale.length > 0 && `, ${stale.length} parça 90 gündür giyilmemiş`}. Bir kombine sok ya da arşivle.
            </p>
            <ul className="flex flex-wrap gap-2">
              {[...neverWorn, ...stale].slice(0, 12).map((i) => (
                <li key={i.id}>
                  <Link href={`/parca/${i.id}`} className="block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/foto/${i.thumb_path}`} alt={name(i)} className="h-16 w-16 rounded-xl bg-surface-2 object-cover ring-1 ring-border" />
                  </Link>
                </li>
              ))}
            </ul>
            {neverWorn.length + stale.length > 12 && <p className="mt-2 text-xs text-muted">+{neverWorn.length + stale.length - 12} daha</p>}
          </section>
        )}

        {ov.first_wear && <p className="text-center text-xs text-muted">Günlük {formatDate(ov.first_wear)} tarihinden beri tutuluyor.</p>}
      </div>
    </>
  );
}
