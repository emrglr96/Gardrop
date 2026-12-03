"use client";
/**
 * Tarayıcıda fotoğraf hazırlama: EXIF yönüne göre döndür, uzun kenarı küçült, WebP üret.
 * Sunucuya ham fotoğraf gitmez; 1200 px ana görsel + 300 px küçük görsel yüklenir.
 */

export interface Prepared {
  blob: Blob;
  width: number;
  height: number;
}

async function loadBitmap(src: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(src, { imageOrientation: "from-image" });
  } catch {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(src);
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = reject;
      img.src = url;
    });
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Uzun kenarı maxSide'a indirir; WebP (desteklenmezse PNG/JPEG) döner. Saydamlık korunur. */
export async function resizeImage(src: Blob, maxSide: number, quality = 0.82, keepAlpha = false): Promise<Prepared> {
  const bmp = await loadBitmap(src);
  const w0 = bmp.width;
  const h0 = bmp.height;
  const scale = Math.min(1, maxSide / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * scale));
  const h = Math.max(1, Math.round(h0 * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  if (!keepAlpha) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(bmp, 0, 0, w, h);
  if ("close" in bmp) bmp.close();
  let blob = await canvasToBlob(canvas, "image/webp", quality);
  if (!blob || blob.type !== "image/webp") {
    blob = await canvasToBlob(canvas, keepAlpha ? "image/png" : "image/jpeg", quality);
  }
  if (!blob) throw new Error("Fotoğraf işlenemedi.");
  return { blob, width: w, height: h };
}

/**
 * Arka planı tarayıcıda siler (model ilk seferde indirilir). Hata olursa fırlatır; çağıran orijinale döner.
 * Model yalnızca maske üretir; ürün pikselleri orijinalden alınır, maske sertleştirilir ve beyaz zemine
 * bindirilir. Böylece ürünün rengi değişmez, yarı saydam "solgun" alanlar oluşmaz.
 */
export async function removeBackgroundInBrowser(src: Blob, onProgress?: (p: number) => void): Promise<Blob> {
  const mod = await import("@imgly/background-removal");
  // Yalnızca maske (ham alpha8: w*h bayt), kaynakla aynı boyutta.
  const maskBlob = await mod.segmentForeground(src, {
    model: "isnet_fp16",
    output: { format: "image/x-alpha8" },
    progress: (_key, current, total) => {
      if (onProgress && total > 0) onProgress(current / total);
    },
  });
  const img = await loadBitmap(src);
  const w = img.width;
  const h = img.height;
  const raw = new Uint8Array(await maskBlob.arrayBuffer());
  // Kütüphane maskeyi tek kanal (w*h) ya da RGBA (w*h*4, alpha son kanal) olarak verebilir.
  const stride = raw.length === w * h ? 1 : raw.length === w * h * 4 ? 4 : 0;
  if (!stride) throw new Error(`Maske boyutu uyuşmadı (${raw.length} / ${w}x${h}).`);
  const maskAt = (j: number) => raw[stride === 1 ? j : j * 4 + 3];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const pix = ctx.getImageData(0, 0, w, h);

  // Sert eşik + dar yumuşak kenar: ürün pikselleri olduğu gibi kalır, arka plan beyaz olur.
  const LO = 70;
  const HI = 170;
  const d = pix.data;
  for (let i = 0, j = 0; i < d.length; i += 4, j++) {
    const a = maskAt(j);
    const k = a <= LO ? 0 : a >= HI ? 1 : (a - LO) / (HI - LO);
    if (k === 1) continue;
    d[i] = Math.round(d[i] * k + 255 * (1 - k));
    d[i + 1] = Math.round(d[i + 1] * k + 255 * (1 - k));
    d[i + 2] = Math.round(d[i + 2] * k + 255 * (1 - k));
  }
  ctx.putImageData(pix, 0, 0);
  if ("close" in img) img.close();
  const out = (await canvasToBlob(canvas, "image/webp", 0.9)) ?? (await canvasToBlob(canvas, "image/jpeg", 0.9));
  if (!out) throw new Error("Arka plan işlenemedi.");
  return out;
}

export function extForBlob(b: Blob): string {
  if (b.type === "image/png") return "png";
  if (b.type === "image/jpeg") return "jpg";
  return "webp";
}
