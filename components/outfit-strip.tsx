import Link from "next/link";
import { CATEGORY_LABELS, SLOT_LABELS } from "@/lib/constants";
import type { Item } from "@/lib/types";

/** Kombin parçalarını yan yana küçük fotoğraflarla gösterir. */
export function OutfitStrip({ items, size = "md", link = true }: { items: Item[]; size?: "sm" | "md"; link?: boolean }) {
  const cls = size === "sm" ? "h-14 w-14 rounded-xl" : "h-24 w-24 rounded-2xl";
  return (
    <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {items.map((i) => {
        const inner = (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/foto/${i.thumb_path}`} alt={i.name ?? CATEGORY_LABELS[i.category]} loading="lazy" className={`${cls} shrink-0 bg-surface-2 object-cover ring-1 ring-border`} />
            {size === "md" && <span className="block w-24 truncate text-center text-[11px] text-muted">{i.name ?? CATEGORY_LABELS[i.category] ?? SLOT_LABELS[i.slot]}</span>}
          </>
        );
        return (
          <li key={i.id} className="shrink-0">
            {link ? <Link href={`/parca/${i.id}`}>{inner}</Link> : inner}
          </li>
        );
      })}
    </ul>
  );
}
