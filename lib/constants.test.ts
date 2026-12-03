import { describe, expect, it } from "vitest";
import { CATEGORIES, CATEGORY_LABELS, SLOTS, SLOT_LABELS, seasonForDate } from "./constants";

describe("sabitler", () => {
  it("her slotun etiketi ve kategorisi var", () => {
    for (const s of SLOTS) {
      expect(SLOT_LABELS[s]).toBeTruthy();
      expect(CATEGORIES[s].length).toBeGreaterThan(0);
    }
  });
  it("her kategorinin Türkçe etiketi var", () => {
    for (const cats of Object.values(CATEGORIES)) {
      for (const c of cats) expect(CATEGORY_LABELS[c], c).toBeTruthy();
    }
  });
  it("mevsim tarihe göre doğru", () => {
    expect(seasonForDate(new Date(2026, 11, 3))).toBe("kis");
    expect(seasonForDate(new Date(2026, 6, 1))).toBe("yaz");
  });
});
