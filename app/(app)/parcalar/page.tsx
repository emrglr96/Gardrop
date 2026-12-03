import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/data/items";
import { PageHeader } from "@/components/page-header";
import { ItemGrid } from "@/components/item-grid";
import { IconPlus } from "@/components/icons";

export const metadata = { title: "Tüm parçalar" };

export default async function ParcalarPage({ searchParams }: { searchParams: Promise<{ arsiv?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const items = await listItems(user.id, { status: sp.arsiv ? "arsiv" : "aktif" });
  return (
    <>
      <PageHeader
        title={sp.arsiv ? "Arşiv" : "Tüm parçalar"}
        subtitle={`${items.length} parça`}
        back="/"
        right={
          <Link href="/parca/yeni" aria-label="Parça ekle" className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-fg">
            <IconPlus size={22} />
          </Link>
        }
      />
      <ItemGrid items={items} emptyText={sp.arsiv ? "Arşiv boş." : "Henüz parça yok."} />
      <p className="pb-4 text-center text-xs text-muted">
        {sp.arsiv ? <Link href="/parcalar" className="underline">Aktif parçalar</Link> : <Link href="/parcalar?arsiv=1" className="underline">Arşivi gör</Link>}
      </p>
    </>
  );
}
