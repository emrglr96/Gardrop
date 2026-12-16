import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listWardrobes } from "@/lib/data/wardrobes";
import { listMyChats } from "@/lib/data/chats";
import { PageHeader } from "@/components/page-header";
import { WardrobeCard } from "@/components/wardrobe-card";
import { IconPlus, IconSettings } from "@/components/icons";

export default async function GardropPage() {
  const user = await requireUser();
  const [wardrobes, chats] = await Promise.all([listWardrobes(user.id), listMyChats(user.id).catch(() => [])]);
  const dot = new Set(chats.filter((c) => c.unread > 0 && c.wardrobe_id).map((c) => c.wardrobe_id as string));
  const total = wardrobes.reduce((a, w) => a + (w.item_count ?? 0), 0);

  return (
    <>
      <PageHeader
        title="Gardrop"
        subtitle={total === 0 ? user.name : `${user.name} · ${total} parça`}
        right={
          <Link href="/ayarlar" aria-label="Ayarlar" className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 text-fg">
            <IconSettings size={20} />
          </Link>
        }
      />
      {total > 0 && (
        <div className="flex gap-2 px-4 pt-4">
          <Link href="/parcalar" className="btn-secondary flex-1 py-3 text-sm">
            Tüm parçalar ({total})
          </Link>
          <Link href="/parca/yeni" className="btn-primary flex-1 py-3 text-sm">
            <IconPlus size={18} /> Parça ekle
          </Link>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 p-4">
        {wardrobes.map((w, i) => (
          <WardrobeCard key={w.id} w={w} priority={i < 2} dot={dot.has(w.id)} />
        ))}
        <Link
          href="/ayarlar#gardroplar"
          className="flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-border text-muted active:bg-surface-2"
        >
          <IconPlus size={28} />
          <span className="text-sm font-medium">Gardrop ekle</span>
        </Link>
      </div>
    </>
  );
}
