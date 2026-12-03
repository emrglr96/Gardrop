"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { extForBlob, removeBackgroundInBrowser, resizeImage } from "@/lib/image-client";
import { CATEGORY_LABELS, COLOR_LABELS } from "@/lib/constants";
import type { Item, Wardrobe } from "@/lib/types";
import { IconCamera, IconImage, IconX } from "./icons";

type Status = "hazirlaniyor" | "arkaplan" | "hazir" | "yukleniyor" | "tamam" | "hata";

interface Pending {
  key: string;
  file: File;
  preview: string;
  status: Status;
  progress: number;
  photo?: Blob;
  thumb?: Blob;
  /** Arka plan silinmeden önceki fotoğraf (AI renk etiketi için). */
  original?: Blob;
  bgDone?: boolean;
  bgFailed?: boolean;
  item?: Item;
  ai?: boolean;
  error?: string;
}

const STATUS_TEXT: Record<Status, string> = {
  hazirlaniyor: "Hazırlanıyor",
  arkaplan: "Arka plan siliniyor",
  hazir: "Hazır",
  yukleniyor: "Yükleniyor ve etiketleniyor",
  tamam: "Kaydedildi",
  hata: "Hata",
};

export function NewItemFlow({ wardrobes, defaultWardrobeId }: { wardrobes: Wardrobe[]; defaultWardrobeId?: string }) {
  const router = useRouter();
  const [wardrobeId, setWardrobeId] = useState(defaultWardrobeId ?? wardrobes[0]?.id ?? "");
  const [removeBg, setRemoveBg] = useState(true);
  const [queue, setQueue] = useState<Pending[]>([]);
  const [saving, setSaving] = useState(false);
  const bgBusy = useRef(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const patch = useCallback((key: string, p: Partial<Pending>) => {
    setQueue((q) => q.map((x) => (x.key === key ? { ...x, ...p } : x)));
  }, []);

  // Dosya seçilince: önizleme + küçültme hemen; arka plan silme sırayla, kaydı asla beklemez.
  const addFiles = useCallback(
    async (files: FileList | null) => {
      if (!files) return;
      const items: Pending[] = Array.from(files)
        .filter((f) => f.type.startsWith("image/"))
        .map((file) => ({ key: crypto.randomUUID(), file, preview: URL.createObjectURL(file), status: "hazirlaniyor", progress: 0 }));
      setQueue((q) => [...q, ...items]);
      for (const it of items) {
        try {
          const [photo, thumb] = await Promise.all([resizeImage(it.file, 1200, 0.82), resizeImage(it.file, 300, 0.8)]);
          patch(it.key, { photo: photo.blob, thumb: thumb.blob, original: photo.blob, status: "hazir" });
        } catch (e) {
          patch(it.key, { status: "hata", error: e instanceof Error ? e.message : "Fotoğraf okunamadı" });
        }
      }
    },
    [patch],
  );

  // Arka plan silme kuyruğu (tek tek; cihazı yormasın). Kaydı asla beklemez.
  useEffect(() => {
    if (!removeBg || bgBusy.current) return;
    const next = queue.find((q) => q.status === "hazir" && !q.bgDone && q.photo);
    if (!next) return;
    bgBusy.current = true;
    let started = false;
    const t = setTimeout(async () => {
      started = true;
      patch(next.key, { status: "arkaplan", progress: 0 });
      try {
        const cut = await removeBackgroundInBrowser(next.photo!, (p) => patch(next.key, { progress: p }));
        const [photo, thumb] = await Promise.all([resizeImage(cut, 1200, 0.85), resizeImage(cut, 300, 0.8)]);
        setQueue((q) =>
          q.map((x) =>
            // Bu arada kullanıcı kaydetmiş olabilir; o zaman dokunma.
            x.key === next.key && x.status === "arkaplan"
              ? { ...x, photo: photo.blob, thumb: thumb.blob, bgDone: true, status: "hazir", preview: URL.createObjectURL(photo.blob) }
              : x,
          ),
        );
      } catch (e) {
        // Arka plan silinemedi: orijinalle devam, kullanıcıya küçük not.
        patch(next.key, { bgDone: true, bgFailed: true, status: "hazir", error: e instanceof Error ? e.message : "Arka plan silinemedi" });
      } finally {
        bgBusy.current = false;
        setQueue((q) => [...q]); // kuyruğu yeniden değerlendir
      }
    }, 0);
    return () => {
      // Efekt iptal edildiyse (örn. kuyruk değişti) ve iş henüz başlamadıysa kilidi bırak.
      clearTimeout(t);
      if (!started) bgBusy.current = false;
    };
  }, [queue, removeBg, patch]);

  async function uploadOne(p: Pending) {
    const fd = new FormData();
    fd.set("wardrobe_id", wardrobeId);
    fd.set("photo", p.photo!, `foto.${extForBlob(p.photo!)}`);
    fd.set("thumb", p.thumb!, `kucuk.${extForBlob(p.thumb!)}`);
    if (p.bgDone && !p.bgFailed && p.original) fd.set("original", p.original, `orijinal.${extForBlob(p.original)}`);
    const res = await fetch("/api/parca/yukle", { method: "POST", body: fd });
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(j.error ?? `Yükleme başarısız (${res.status})`);
    }
    return (await res.json()) as { item: Item; ai: boolean };
  }

  async function saveAll() {
    const ready = queue.filter((q) => (q.status === "hazir" || q.status === "arkaplan") && q.photo && q.thumb);
    if (!ready.length || !wardrobeId) return;
    setSaving(true);
    for (const r of ready) patch(r.key, { status: "yukleniyor" });
    const worker = async (list: Pending[]) => {
      for (const p of list) {
        try {
          const { item, ai } = await uploadOne(p);
          patch(p.key, { status: "tamam", item, ai });
        } catch (e) {
          patch(p.key, { status: "hata", error: e instanceof Error ? e.message : "Hata" });
        }
      }
    };
    // İki paralel yükleme
    await Promise.all([worker(ready.filter((_, i) => i % 2 === 0)), worker(ready.filter((_, i) => i % 2 === 1))]);
    setSaving(false);
  }

  const done = queue.filter((q) => q.status === "tamam");
  const pending = queue.filter((q) => q.status !== "tamam");
  const canSave = !saving && queue.some((q) => (q.status === "hazir" || q.status === "arkaplan") && q.photo);

  // Tek parça kaydedildiyse doğrudan düzenleme ekranına geç.
  useEffect(() => {
    if (!saving && queue.length === 1 && done.length === 1) router.replace(`/parca/${done[0].item!.id}?yeni=1`);
  }, [saving, queue.length, done, router]);

  return (
    <div className="flex flex-col gap-4 p-4">
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => addFiles(e.target.files)} />
      <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />

      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="btn-primary flex-col gap-1 py-5" onClick={() => cameraRef.current?.click()}>
          <IconCamera size={26} />
          Fotoğraf çek
        </button>
        <button type="button" className="btn-secondary flex-col gap-1 py-5" onClick={() => galleryRef.current?.click()}>
          <IconImage size={26} />
          Galeriden seç
        </button>
      </div>

      <div className="card flex flex-col gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Gardrop</span>
          <select className="input" value={wardrobeId} onChange={(e) => setWardrobeId(e.target.value)}>
            {wardrobes.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm">
            <span className="font-medium">Arka planı sil</span>
            <span className="block text-xs text-muted">Telefonda çalışır; ilk seferde biraz sürer. Kaydı beklemez.</span>
          </span>
          <input type="checkbox" className="h-6 w-6 accent-accent" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} />
        </label>
      </div>

      {pending.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {pending.map((p) => (
            <li key={p.key} className="relative aspect-square overflow-hidden rounded-2xl bg-surface-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.preview} alt="" className="h-full w-full object-cover" />
              {p.status !== "hazir" && (
                <div className="absolute inset-x-0 bottom-0 bg-black/60 px-2 py-1 text-[11px] text-white">
                  {STATUS_TEXT[p.status]}
                  {p.status === "arkaplan" && p.progress > 0 && ` ${Math.round(p.progress * 100)}%`}
                  {p.status === "hata" && p.error && <span className="block truncate">{p.error}</span>}
                </div>
              )}
              {p.status === "hazir" && p.bgDone && !p.bgFailed && (
                <span className="absolute left-1.5 top-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] text-white">arka plan yok</span>
              )}
              {p.status === "hazir" && p.bgFailed && (
                <span className="absolute left-1.5 top-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] text-white" title={p.error}>
                  arka plan silinemedi
                </span>
              )}
              {(p.status === "hazir" || p.status === "hata" || p.status === "hazirlaniyor" || p.status === "arkaplan") && (
                <button
                  type="button"
                  aria-label="Kaldır"
                  className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white"
                  onClick={() => setQueue((q) => q.filter((x) => x.key !== p.key))}
                >
                  <IconX size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {pending.length > 0 && (
        <button type="button" className="btn-primary" disabled={!canSave} onClick={saveAll}>
          {saving ? "Kaydediliyor…" : `Kaydet (${pending.filter((p) => p.photo && p.status !== "hata").length})`}
        </button>
      )}

      {done.length > 0 && queue.length > 1 && (
        <section className="card">
          <h2 className="mb-2 font-semibold">Kaydedildi ({done.length})</h2>
          <ul className="divide-y divide-border">
            {done.map((p) => (
              <li key={p.key} className="flex items-center gap-3 py-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/foto/${p.item!.thumb_path}`} alt="" className="h-14 w-14 rounded-xl bg-surface-2 object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.item!.name ?? CATEGORY_LABELS[p.item!.category]}</p>
                  <p className="truncate text-xs text-muted">
                    {CATEGORY_LABELS[p.item!.category]} · {COLOR_LABELS[p.item!.color_main]}
                    {p.ai ? "" : " · etiketleri kontrol et"}
                  </p>
                </div>
                <Link href={`/parca/${p.item!.id}`} className="btn-secondary px-3 py-2 text-sm">
                  Düzenle
                </Link>
              </li>
            ))}
          </ul>
          {pending.length === 0 && (
            <Link href={`/gardrop/${wardrobeId}`} className="btn-primary mt-3 w-full">
              Gardroba git
            </Link>
          )}
        </section>
      )}
    </div>
  );
}
