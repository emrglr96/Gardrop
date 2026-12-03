import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listWardrobes } from "@/lib/data/wardrobes";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { WardrobeChip } from "@/components/wardrobe-chip";
import { IconPlus, IconSettings } from "@/components/icons";

export default async function GardropPage() {
  const user = await requireUser();
  const wardrobes = await listWardrobes(user.id);

  return (
    <>
      <PageHeader
        title="Gardrop"
        subtitle={user.name}
        right={
          <Link href="/ayarlar" aria-label="Ayarlar" className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 text-fg">
            <IconSettings size={20} />
          </Link>
        }
      />
      <div className="flex gap-2 overflow-x-auto px-4 py-3">
        <span className="chip chip-active">Hepsi</span>
        {wardrobes.map((w) => (
          <WardrobeChip key={w.id} w={w} />
        ))}
        <Link href="/ayarlar#gardroplar" className="chip">
          <IconPlus size={16} /> Gardrop
        </Link>
      </div>
      <EmptyState
        icon="camera"
        title="İlk parçanı ekle"
        text="Fotoğrafını çek, etiketler otomatik dolsun. Parça ekleme akışı bir sonraki aşamada geliyor."
        action={{ href: "/ayarlar#gardroplar", label: "Gardropları düzenle" }}
      />
    </>
  );
}
