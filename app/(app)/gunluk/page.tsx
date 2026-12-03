import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listWears, wearMonths } from "@/lib/data/wears";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { OutfitStrip } from "@/components/outfit-strip";
import { IconChevronLeft, IconPlus } from "@/components/icons";
import { OCCASION_LABELS } from "@/lib/constants";
import { formatDate, toISODate } from "@/lib/format";

export const metadata = { title: "Günlük" };

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const shiftMonth = (m: string, d: number) => {
  const y = Number(m.slice(0, 4));
  const mo = Number(m.slice(5, 7)) - 1 + d;
  const dt = new Date(y, mo, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
};
const DAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

export default async function GunlukPage({ searchParams }: { searchParams: Promise<{ ay?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const month = sp.ay && /^\d{4}-\d{2}$/.test(sp.ay) ? sp.ay : toISODate().slice(0, 7);
  const [wears, months] = await Promise.all([listWears(user.id, month), wearMonths(user.id)]);
  const total = months.reduce((a, m) => a + m.n, 0);
  const groups = new Map<string, typeof wears>();
  for (const w of wears) groups.set(w.worn_on, [...(groups.get(w.worn_on) ?? []), w]);
  const today = toISODate();

  return (
    <>
      <PageHeader
        title="Günlük"
        subtitle={total ? `${total} giyim kaydı` : undefined}
        right={
          <Link href="/gunluk/yeni" aria-label="Günlüğe yaz" className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-fg">
            <IconPlus size={22} />
          </Link>
        }
      />
      <div className="flex items-center justify-between px-4 pt-3">
        <Link href={`/gunluk?ay=${shiftMonth(month, -1)}`} aria-label="Önceki ay" className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2">
          <IconChevronLeft />
        </Link>
        <p className="font-semibold">
          {monthLabel(month)} <span className="text-sm font-normal text-muted">· {wears.length} giyim</span>
        </p>
        <Link href={`/gunluk?ay=${shiftMonth(month, 1)}`} aria-label="Sonraki ay" className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2">
          <span className="rotate-180">
            <IconChevronLeft />
          </span>
        </Link>
      </div>

      {wears.length === 0 ? (
        <EmptyState
          icon="calendar"
          title={total === 0 ? "Günlük boş" : "Bu ay kayıt yok"}
          text="Ne giydiğini fotoğrafla kaydet; parçaların giyim sayısı ve giyim başı maliyeti buradan hesaplanır."
          action={{ href: "/gunluk/yeni", label: "Bugünü yaz" }}
        />
      ) : (
        <div className="flex flex-col gap-4 p-4">
          {Array.from(groups.entries()).map(([date, list]) => (
            <section key={date}>
              <h2 className="mb-2 px-1 text-sm font-semibold">
                {date === today ? "Bugün" : formatDate(date)} <span className="font-normal text-muted">· {DAYS[new Date(date + "T00:00:00").getDay()]}</span>
              </h2>
              <ul className="flex flex-col gap-2">
                {list.map((w) => (
                  <li key={w.id}>
                    <Link href={`/gunluk/${w.id}`} className="card flex gap-3 p-3">
                      {w.thumb_path ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/api/foto/${w.thumb_path}`} alt="" className="h-24 w-20 shrink-0 rounded-xl bg-surface-2 object-cover" />
                      ) : (
                        <div className="flex h-24 w-20 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-xs text-muted">fotoğraf yok</div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{w.outfit_name ?? (w.items.length ? `Kombin (${w.items.length} parça)` : "Kombinsiz kayıt")}</p>
                        <p className="text-xs text-muted">
                          {w.occasion ? OCCASION_LABELS[w.occasion] : "Ortam seçilmedi"}
                          {w.rating ? ` · ${"★".repeat(w.rating)}` : ""}
                        </p>
                        {w.items.length > 0 && (
                          <div className="mt-2">
                            <OutfitStrip items={w.items} size="sm" link={false} />
                          </div>
                        )}
                        {w.note && <p className="mt-1 truncate text-xs text-muted">{w.note}</p>}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
