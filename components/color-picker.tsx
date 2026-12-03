import { WARDROBE_COLORS, WARDROBE_COLOR_HEX, WARDROBE_COLOR_LABELS, type WardrobeColor } from "@/lib/constants";

/** Form içinde radyo olarak çalışan renk seçici. */
export function ColorPicker({ name, value, idPrefix }: { name: string; value: WardrobeColor; idPrefix: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Renk">
      {WARDROBE_COLORS.map((c) => (
        <label key={c} className="cursor-pointer" title={WARDROBE_COLOR_LABELS[c]}>
          <input type="radio" name={name} value={c} defaultChecked={c === value} className="peer sr-only" id={`${idPrefix}-${c}`} />
          <span
            className="block h-8 w-8 rounded-full border-2 border-transparent ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-checked:ring-fg"
            style={{ background: WARDROBE_COLOR_HEX[c] }}
          />
        </label>
      ))}
    </div>
  );
}
