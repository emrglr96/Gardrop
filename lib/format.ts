/** gg.aa.yyyy */
export function formatDate(d: string | Date): string {
  const date = typeof d === "string" ? new Date(d + (d.length === 10 ? "T00:00:00" : "")) : d;
  const gg = String(date.getDate()).padStart(2, "0");
  const aa = String(date.getMonth() + 1).padStart(2, "0");
  return `${gg}.${aa}.${date.getFullYear()}`;
}

/** yyyy-mm-dd (yerel saat) */
export function toISODate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const g = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${g}`;
}

export function formatMoney(n: number | null | undefined): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);
}
