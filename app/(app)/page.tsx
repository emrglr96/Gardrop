import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listWardrobes } from "@/lib/data/wardrobes";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";

export default async function GardropPage() {
  const user = await requireUser();
  const wardrobes = await listWardrobes(user.id);

  return (
    <>
      <PageHeader
        title="Gardrop"
        subtitle={user.name}
        right={
          <Link href="/ayarlar" aria-label="Ayarlar" className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 text-lg">
            ⚙️
          </Link>
        }
      />
      <div className="flex gap-2 overflow-x-auto px-4 py-3">
        <span className="chip chip-active">Hepsi</span>
        {wardrobes.map((w) => (
          <span key={w.id} className="chip">
            {w.icon} {w.name}
          </span>
        ))}
        <Link href="/ayarlar#gardroplar" className="chip">
          + Gardrop
        </Link>
      </div>
      <EmptyState
        icon="📷"
        title="İlk parçanı ekle"
        text="Parça ekleme akışı bir sonraki aşamada geliyor. Şimdilik Ayarlar'dan gardroplarını düzenleyebilirsin."
        action={{ href: "/ayarlar#gardroplar", label: "Gardropları düzenle" }}
      />
    </>
  );
}
