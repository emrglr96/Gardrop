"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { extForBlob, resizeImage } from "@/lib/image-client";
import { IconCamera } from "./icons";

/** Günlük kaydının fotoğrafını değiştirir/ekler. */
export function FitPhotoReplace({ wearId, hasPhoto }: { wearId: string; hasPhoto: boolean }) {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function onFile(f: File | null) {
    if (!f) return;
    setBusy(true);
    setError(null);
    try {
      const [photo, thumb] = await Promise.all([resizeImage(f, 1200, 0.82), resizeImage(f, 400, 0.8)]);
      const fd = new FormData();
      fd.set("wear_id", wearId);
      fd.set("photo", photo.blob, `fit.${extForBlob(photo.blob)}`);
      fd.set("thumb", thumb.blob, `fit_t.${extForBlob(thumb.blob)}`);
      const res = await fetch("/api/gunluk/foto", { method: "POST", body: fd });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Yüklenemedi");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hata");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-1">
      <input ref={ref} type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
      <button type="button" className="btn-secondary w-full" disabled={busy} onClick={() => ref.current?.click()}>
        <IconCamera size={20} /> {busy ? "Yükleniyor…" : hasPhoto ? "Fotoğrafı değiştir" : "Fotoğraf ekle"}
      </button>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
