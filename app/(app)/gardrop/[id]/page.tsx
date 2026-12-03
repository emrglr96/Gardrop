import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getWardrobe } from "@/lib/data/wardrobes";
import { WARDROBE_COLOR_HEX, wardrobeKindImage } from "@/lib/constants";
import { EmptyState } from "@/components/empty-state";
import { IconChevronLeft, IconSettings } from "@/components/icons";

export default async function WardrobePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const w = await getWardrobe(user.id, id);
  if (!w) notFound();
  const hex = WARDROBE_COLOR_HEX[w.color];
  const n = w.item_count ?? 0;

  return (
    <>
      <div className="relative h-56 w-full overflow-hidden">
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
          <h1 className="text-2xl font-semibold leading-tight drop-shadow">{w.name}</h1>
          <p className="text-sm text-white/80">{n === 0 ? "Henüz boş" : `${n} parça`}</p>
        </div>
      </div>
      {n === 0 && (
        <EmptyState
          icon="camera"
          title="Bu gardrop henüz boş"
          text="Fotoğrafını çek, parça buraya eklensin. Parça ekleme akışı bir sonraki aşamada geliyor."
        />
      )}
    </>
  );
}
