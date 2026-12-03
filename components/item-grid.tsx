"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { CATEGORY_LABELS, COLOR_LABELS, SLOT_LABELS, type Slot } from "@/lib/constants";
import type { Item } from "@/lib/types";
import { IconSearch } from "./icons";

/** Parça ızgarası: arama + slot filtresi istemcide (300 parça için anında). */
export function ItemGrid({ items, emptyText }: { items: Item[]; emptyText?: string }) {
  const [q, setQ] = useState("");
  const [slot, setSlot] = useState<Slot | "">("");
  const slots = useMemo(() => Array.from(new Set(items.map((i) => i.slot))) as Slot[], [items]);
  const list = useMemo(() => {
    const t = q.trim().toLocaleLowerCase("tr");
    return items.filter((i) => {
      if (slot && i.slot !== slot) return false;
      if (!t) return true;
      const hay = [i.name, CATEGORY_LABELS[i.category], COLOR_LABELS[i.color_main], i.brand, SLOT_LABELS[i.slot]]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("tr");
      return hay.includes(t);
    });
  }, [items, q, slot]);

  return (
    <div className="flex flex-col gap-3 p-4">
      <label className="relative block">
        <IconSearch size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input className="input pl-11" placeholder="Ara: lacivert, gömlek, marka…" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {slots.length > 1 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4">
          <button type="button" className={`chip ${slot === "" ? "chip-active" : ""}`} onClick={() => setSlot("")}>
            Hepsi
          </button>
          {slots.map((s) => (
            <button key={s} type="button" className={`chip ${slot === s ? "chip-active" : ""}`} onClick={() => setSlot(s)}>
              {SLOT_LABELS[s]}
            </button>
          ))}
        </div>
      )}
      {list.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">{items.length === 0 ? (emptyText ?? "Henüz parça yok.") : "Eşleşen parça yok."}</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {list.map((i) => (
            <li key={i.id}>
              <Link href={`/parca/${i.id}`} className="block overflow-hidden rounded-2xl bg-surface-2 ring-1 ring-border">
                <div className="aspect-square">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/foto/${i.thumb_path}`} alt={i.name ?? ""} loading="lazy" className="h-full w-full object-cover" />
                </div>
                <p className="truncate px-2 py-1.5 text-xs">{i.name ?? CATEGORY_LABELS[i.category]}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
