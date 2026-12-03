"use client";
import { useState } from "react";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  COLORS,
  COLOR_HEX,
  COLOR_LABELS,
  FORMALITY_LABELS,
  PATTERNS,
  PATTERN_LABELS,
  SEASONS,
  SEASON_LABELS,
  SLOTS,
  SLOT_LABELS,
  WARMTH_LABELS,
  type Slot,
} from "@/lib/constants";
import type { Item, Wardrobe } from "@/lib/types";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

/** Parça etiket formu. Slot değişince kategori listesi değişir. Sunucu aksiyonu dışarıdan gelir. */
export function ItemForm({ item, wardrobes, action, submitLabel = "Kaydet" }: {
  item: Item;
  wardrobes: Wardrobe[];
  action: (form: FormData) => void | Promise<void>;
  submitLabel?: string;
}) {
  const [slot, setSlot] = useState<Slot>(item.slot);
  const cats = CATEGORIES[slot];
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={item.id} />
      <Field label="Ad">
        <input name="name" defaultValue={item.name ?? ""} className="input" maxLength={60} placeholder="Örn. Lacivert chino" />
      </Field>
      <Field label="Gardrop">
        <select name="wardrobe_id" defaultValue={item.wardrobe_id} className="input">
          {wardrobes.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tür">
          <select name="slot" value={slot} onChange={(e) => setSlot(e.target.value as Slot)} className="input">
            {SLOTS.map((s) => (
              <option key={s} value={s}>
                {SLOT_LABELS[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Kategori">
          <select name="category" defaultValue={cats.includes(item.category) ? item.category : cats[0]} className="input" key={slot}>
            {cats.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c] ?? c}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Ana renk">
          <ColorSelect name="color_main" value={item.color_main} />
        </Field>
        <Field label="İkinci renk">
          <ColorSelect name="color_secondary" value={item.color_secondary ?? ""} allowNone />
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Desen">
          <select name="pattern" defaultValue={item.pattern} className="input px-3">
            {PATTERNS.map((p) => (
              <option key={p} value={p}>
                {PATTERN_LABELS[p]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Resmiyet">
          <select name="formality" defaultValue={item.formality} className="input px-3">
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {FORMALITY_LABELS[n]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Kalınlık">
          <select name="warmth" defaultValue={item.warmth} className="input px-3">
            {[1, 2, 3].map((n) => (
              <option key={n} value={n}>
                {WARMTH_LABELS[n]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Mevsimler</span>
        <div className="flex flex-wrap gap-2">
          {SEASONS.map((s) => (
            <label key={s} className="cursor-pointer">
              <input type="checkbox" name="seasons" value={s} defaultChecked={item.seasons.includes(s)} className="peer sr-only" />
              <span className="chip peer-checked:border-accent peer-checked:bg-accent peer-checked:text-accent-fg">{SEASON_LABELS[s]}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Marka">
          <input name="brand" defaultValue={item.brand ?? ""} className="input" maxLength={40} />
        </Field>
        <Field label="Fiyat (₺)">
          <input name="price" defaultValue={item.price ?? ""} className="input" inputMode="decimal" placeholder="0" />
        </Field>
      </div>
      <Field label="Alınma tarihi">
        <input name="bought_on" type="date" defaultValue={item.bought_on ?? ""} className="input" />
      </Field>
      <input type="hidden" name="status" value={item.status} />
      <button className="btn-primary">{submitLabel}</button>
    </form>
  );
}

function ColorSelect({ name, value, allowNone }: { name: string; value: string; allowNone?: boolean }) {
  const [v, setV] = useState(value);
  return (
    <span className="relative block">
      <span
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full ring-1 ring-border"
        style={{ background: v ? COLOR_HEX[v as keyof typeof COLOR_HEX] : "transparent" }}
      />
      <select name={name} value={v} onChange={(e) => setV(e.target.value)} className="input pl-10">
        {allowNone && <option value="">Yok</option>}
        {COLORS.map((c) => (
          <option key={c} value={c}>
            {COLOR_LABELS[c]}
          </option>
        ))}
      </select>
    </span>
  );
}
