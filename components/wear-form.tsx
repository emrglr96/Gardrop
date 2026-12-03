"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { extForBlob, resizeImage } from "@/lib/image-client";
import { OCCASIONS, OCCASION_LABELS, type Occasion } from "@/lib/constants";
import type { OutfitWithItems } from "@/lib/data/outfits";
import { OutfitStrip } from "./outfit-strip";
import { IconCamera, IconX } from "./icons";

export interface WearDefaults {
  outfit_id?: string | null;
  worn_on: string;
  occasion?: Occasion | null;
  rating?: number | null;
  note?: string | null;
}

/** Günlük kaydı formu (yeni). Fotoğraf isteğe bağlı; cihazda küçültülür. */
export function WearForm({ outfits, defaults }: { outfits: OutfitWithItems[]; defaults: WearDefaults }) {
  const router = useRouter();
  const [outfitId, setOutfitId] = useState(defaults.outfit_id ?? outfits[0]?.id ?? "");
  const [rating, setRating] = useState<number>(defaults.rating ?? 0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const selected = outfits.find((o) => o.id === outfitId);

  function pick(f: File | null) {
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData(e.currentTarget);
      fd.set("outfit_id", outfitId);
      fd.set("rating", String(rating || ""));
      if (file) {
        const [photo, thumb] = await Promise.all([resizeImage(file, 1200, 0.82), resizeImage(file, 400, 0.8)]);
        fd.set("photo", photo.blob, `fit.${extForBlob(photo.blob)}`);
        fd.set("thumb", thumb.blob, `fit_t.${extForBlob(thumb.blob)}`);
      }
      const res = await fetch("/api/gunluk", { method: "POST", body: fd });
      const j = (await res.json().catch(() => ({}))) as { wear?: { id: string }; error?: string };
      if (!res.ok || !j.wear) throw new Error(j.error ?? "Kaydedilemedi");
      router.replace(`/gunluk/${j.wear.id}?yeni=1`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hata");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 p-4">
      <input ref={fileRef} type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">Fit check</h2>
        {preview ? (
          <div className="relative overflow-hidden rounded-2xl bg-surface-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="" className="max-h-96 w-full object-contain" />
            <button type="button" aria-label="Fotoğrafı kaldır" className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white" onClick={() => pick(null)}>
              <IconX size={16} />
            </button>
          </div>
        ) : (
          <button type="button" className="btn-secondary py-5" onClick={() => fileRef.current?.click()}>
            <IconCamera size={22} /> Fotoğraf ekle (isteğe bağlı)
          </button>
        )}
      </section>

      <section className="card flex flex-col gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Kombin</span>
          {outfits.length === 0 ? (
            <span className="text-sm text-muted">
              Kayıtlı kombin yok.{" "}
              <Link href="/kombin" className="underline">
                Önce bir kombin kaydet
              </Link>
              . Fotoğrafla yalnızca not da tutabilirsin.
            </span>
          ) : (
            <select className="input" value={outfitId} onChange={(e) => setOutfitId(e.target.value)}>
              <option value="">Kombin seçme</option>
              {outfits.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.favorite ? "★ " : ""}
                  {o.name ?? `Kombin (${o.items.length} parça)`}
                </option>
              ))}
            </select>
          )}
        </label>
        {selected && <OutfitStrip items={selected.items} size="sm" link={false} />}
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Tarih</span>
            <input type="date" name="worn_on" defaultValue={defaults.worn_on} className="input" required />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Ortam</span>
            <select name="occasion" defaultValue={defaults.occasion ?? ""} className="input">
              <option value="">Seç</option>
              {OCCASIONS.map((o) => (
                <option key={o} value={o}>
                  {OCCASION_LABELS[o]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Nasıldı?</span>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-label={`${n} yıldız`} onClick={() => setRating(n === rating ? 0 : n)} className={`h-10 w-10 rounded-full text-xl ${n <= rating ? "text-accent" : "text-muted"}`}>
                {n <= rating ? "★" : "☆"}
              </button>
            ))}
          </div>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Not</span>
          <textarea name="note" defaultValue={defaults.note ?? ""} className="input min-h-20" maxLength={300} placeholder="Örn. Toplantıda rahattı, ayakkabı sıktı." />
        </label>
      </section>
      {error && <p className="text-sm text-danger">{error}</p>}
      <button className="btn-primary" disabled={busy}>
        {busy ? "Kaydediliyor…" : "Günlüğe yaz"}
      </button>
    </form>
  );
}
