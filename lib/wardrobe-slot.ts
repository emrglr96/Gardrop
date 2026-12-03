import type { Slot, WardrobeKind } from "./constants";

/** AI yoksa gardrop türünden makul bir slot tahmini. */
export function guessSlotForWardrobe(kind: WardrobeKind): Slot {
  switch (kind) {
    case "ayakkabilik":
      return "ayakkabi";
    case "cekmece":
      return "ic_giyim";
    case "aksesuar":
    case "canta":
      return "aksesuar";
    default:
      return "ust";
  }
}
