import Link from "next/link";
import Image from "next/image";
import { WARDROBE_COLOR_HEX, wardrobeKindImage } from "@/lib/constants";
import type { Wardrobe } from "@/lib/types";

/** Ana sayfadaki gardrop kartı: gerçek fotoğraf, renk şeridi, ad ve parça sayısı. Tıklayınca gardrop açılır. */
export function WardrobeCard({ w, priority, dot }: { w: Wardrobe; priority?: boolean; dot?: boolean }) {
  const hex = WARDROBE_COLOR_HEX[w.color] ?? WARDROBE_COLOR_HEX.tas;
  const n = w.item_count ?? 0;
  return (
    <Link
      href={`/gardrop/${w.id}`}
      className="group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-surface-2 shadow-sm ring-1 ring-border active:scale-[0.98]"
      style={{ transition: "transform 120ms" }}
    >
      <Image
        src={wardrobeKindImage(w.kind)}
        alt=""
        fill
        sizes="(max-width: 512px) 50vw, 256px"
        priority={priority}
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
      <span className="absolute left-3 top-3 h-2.5 w-10 rounded-full" style={{ background: hex }} />
      {dot && <span className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full bg-white/90 shadow" />}
      <div className="absolute inset-x-0 bottom-0 p-3 text-white">
        <p className="truncate text-base font-semibold leading-tight drop-shadow">{w.name}</p>
        <p className="text-xs text-white/80">{n === 0 ? "Henüz boş" : `${n} parça`}</p>
      </div>
    </Link>
  );
}
