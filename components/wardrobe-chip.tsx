import { WARDROBE_COLOR_HEX } from "@/lib/constants";
import type { Wardrobe } from "@/lib/types";

export function WardrobeChip({ w, active }: { w: Wardrobe; active?: boolean }) {
  const hex = WARDROBE_COLOR_HEX[w.color] ?? WARDROBE_COLOR_HEX.tas;
  return (
    <span
      className="chip"
      style={active ? { background: hex, borderColor: hex, color: "#fff" } : undefined}
    >
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: active ? "#fff" : hex }} />
      {w.name}
    </span>
  );
}
