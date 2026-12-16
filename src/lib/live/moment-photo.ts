"use client";

/** Khoảnh khắc photo: decoded on the phone, scaled down and encoded as WebP (JPEG where the browser cannot encode WebP), about 100 KB at most. */
import { PHOTO_MAX_FILE_BYTES } from "@/lib/avatar-photo";
import { fitMomentImage } from "./social-logic";

export type MomentPhotoResult = { ok: true; img: string } | { ok: false; reason: "not-image" | "too-large" | "unreadable" };

async function decode(file: Blob): Promise<{ width: number; height: number; source: CanvasImageSource; close: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
      return { width: bitmap.width, height: bitmap.height, source: bitmap, close: () => bitmap.close() };
    } catch {
      // fall back to <img>
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("decode"));
    img.src = url;
  });
  return { width: img.naturalWidth, height: img.naturalHeight, source: img, close: () => URL.revokeObjectURL(url) };
}

export async function momentPhotoFromFile(file: File | Blob | null | undefined): Promise<MomentPhotoResult> {
  if (!file) return { ok: false, reason: "not-image" };
  if (file.type && !file.type.startsWith("image/")) return { ok: false, reason: "not-image" };
  if (file.size > PHOTO_MAX_FILE_BYTES) return { ok: false, reason: "too-large" };
  let decoded;
  try {
    decoded = await decode(file);
  } catch {
    return { ok: false, reason: "unreadable" };
  }
  try {
    if (!decoded.width || !decoded.height) return { ok: false, reason: "unreadable" };
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return { ok: false, reason: "unreadable" };
    let webp = true;
    const img = fitMomentImage((maxSide, quality) => {
      const scale = Math.min(1, maxSide / Math.max(decoded.width, decoded.height));
      canvas.width = Math.max(1, Math.round(decoded.width * scale));
      canvas.height = Math.max(1, Math.round(decoded.height * scale));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(decoded.source, 0, 0, canvas.width, canvas.height);
      if (webp) {
        const url = canvas.toDataURL("image/webp", quality);
        if (url.startsWith("data:image/webp")) return url;
        webp = false;
      }
      return canvas.toDataURL("image/jpeg", quality);
    });
    return img ? { ok: true, img } : { ok: false, reason: "too-large" };
  } catch {
    return { ok: false, reason: "unreadable" };
  } finally {
    decoded.close();
  }
}
