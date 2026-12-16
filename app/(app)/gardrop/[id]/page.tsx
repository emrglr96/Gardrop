import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getWardrobe } from "@/lib/data/wardrobes";
import { listItems } from "@/lib/data/items";
import { WARDROBE_COLOR_HEX, wardrobeKindImage } from "@/lib/constants";
import { ItemGrid } from "@/components/item-grid";
import { IconChevronLeft, IconPlus, IconSettings } from "@/components/icons";
import { HiddenChatTrigger } from "@/components/hidden-chat-trigger";
import { listMyChats } from "@/lib/data/chats";

export default async function WardrobePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const w = await getWardrobe(user.id, id);
  if (!w) notFound();
  const [items, chats] = await Promise.all([listItems(user.id, { wardrobeId: w.id }), listMyChats(user.id).catch(() => [])]);
  const chat = chats.find((c) => c.wardrobe_id === w.id) ?? null;
  const hex = WARDROBE_COLOR_HEX[w.color];
  const n = items.length;

  return (
    <>
      <div className="relative h-52 w-full overflow-hidden">
        <Image src={wardrobeKindImage(w.kind)} alt="" fill priority sizes="512px" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/30" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <Link href="/" aria-label="Geri" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur">
            <IconChevronLeft />
          </Link>
          <Link href="/ayarlar#gardroplar" aria-label="Düzenle" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur">
            <IconSettings size={20} />
          </Link>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <span className="mb-2 block h-2.5 w-10 rounded-full" style={{ background: hex }} />
          <HiddenChatTrigger href={chat ? `/sohbet/${chat.id}` : null} className="text-2xl font-semibold leading-tight drop-shadow">
            {w.name}
          </HiddenChatTrigger>
          <p className="text-sm text-white/80">{n === 0 ? "Henüz boş" : `${n} parça`}</p>
        </div>
      </div>
      {n === 0 ? (
        <div className="card mx-4 my-8 flex flex-col items-center gap-3 py-8 text-center">
          <h2 className="text-lg font-semibold">Bu gardrop henüz boş</h2>
          <p className="max-w-xs text-sm text-muted">Fotoğrafını çek; renk, tür ve mevsim etiketleri otomatik dolsun.</p>
          <Link href={`/parca/yeni?gardrop=${w.id}`} className="btn-primary mt-1">
            <IconPlus size={20} /> Parça ekle
          </Link>
        </div>
      ) : (
        <ItemGrid items={items} />
      )}
      {n > 0 && (
        <Link
          href={`/parca/yeni?gardrop=${w.id}`}
          aria-label="Parça ekle"
          className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom)+1rem)] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-fg shadow-lg active:scale-95"
        >
          <IconPlus size={26} />
        </Link>
      )}
    </>
  );
}
