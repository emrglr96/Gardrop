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

/** Arka planı tarayıcıda siler (model ilk seferde indirilir). Hata olursa fırlatır; çağıran orijinale döner. */
export async function removeBackgroundInBrowser(src: Blob, onProgress?: (p: number) => void): Promise<Blob> {
  const mod = await import("@imgly/background-removal");
  return mod.removeBackground(src, {
    model: "isnet_quint8",
    output: { format: "image/png", quality: 0.9 },
    progress: (_key, current, total) => {
      if (onProgress && total > 0) onProgress(current / total);
    },
  });
}

export function extForBlob(b: Blob): string {
  if (b.type === "image/png") return "png";
  if (b.type === "image/jpeg") return "jpg";
  return "webp";
}
