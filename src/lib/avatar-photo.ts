import { useSyncExternalStore } from "react";

/**
 * Optional profile photo from the phone's photo library.
 * The chosen picture is cropped to a square, resized and compressed on the device into a small JPEG data URL
 * (about 160x160, under PHOTO_MAX_CHARS), so it fits in localStorage and can be shared with people in a chat room.
 * It is stored apart from the system avatar id. Choosing a system avatar deletes the photo, so the system avatar shows again.
 */

export const PHOTO_SIZE = 160;
export const PHOTO_QUALITY = 0.72;
/** Hard cap on the stored data URL length (characters). ~24 KB of JPEG at most. */
export const PHOTO_MAX_CHARS = 32_000;
export const PHOTO_PREFIX = "data:image/jpeg;base64,";
export const PHOTO_KEY = "tieulong.avatar-photo.v1";
export const PHOTO_EVENT = "tieulong-avatar-photo";
/** Largest file the picker accepts (a phone photo is usually 2-8 MB). */
export const PHOTO_MAX_FILE_BYTES = 30 * 1024 * 1024;

const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

/** True only for a bounded JPEG data URL, the only photo format the app writes. */
export function isAvatarPhoto(value: unknown): value is string {
  return typeof value === "string" && value.length <= PHOTO_MAX_CHARS && value.length > PHOTO_PREFIX.length && PHOTO_RE.test(value);
}

/** Center-crop rectangle of a w x h image to a square. */
export function squareCrop(width: number, height: number) {
  const side = Math.min(width, height);
  return { sx: Math.floor((width - side) / 2), sy: Math.floor((height - side) / 2), side };
}

/**
 * Picks the JPEG quality (and, if needed, size) so the data URL stays under the cap.
 * `encode(size, quality)` returns the data URL for that size and quality.
 */
export function fitPhoto(encode: (size: number, quality: number) => string, maxChars = PHOTO_MAX_CHARS) {
  for (const size of [PHOTO_SIZE, 128, 96]) {
    for (const quality of [PHOTO_QUALITY, 0.6, 0.5, 0.4]) {
      const url = encode(size, quality);
      if (url.startsWith(PHOTO_PREFIX) && url.length <= maxChars) return url;
    }
  }
  return null;
}

export type PhotoError = "not-image" | "too-large" | "unreadable";
export type PhotoResult = { ok: true; photo: string } | { ok: false; reason: PhotoError };

type Decoded = { width: number; height: number; draw: (ctx: CanvasRenderingContext2D, size: number) => void; close: () => void };

async function decode(file: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
      const crop = squareCrop(bitmap.width, bitmap.height);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, size) => ctx.drawImage(bitmap, crop.sx, crop.sy, crop.side, crop.side, 0, 0, size, size),
        close: () => bitmap.close(),
      };
    } catch {
      // fall back to <img>
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const crop = squareCrop(img.naturalWidth, img.naturalHeight);
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, size) => ctx.drawImage(img, crop.sx, crop.sy, crop.side, crop.side, 0, 0, size, size),
      close: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/** Reads a picked file and returns a small square JPEG data URL, or a reason it could not be used. */
export async function photoFromFile(file: File | Blob | null | undefined): Promise<PhotoResult> {
  if (!file) return { ok: false, reason: "not-image" };
  if (file.type && !file.type.startsWith("image/")) return { ok: false, reason: "not-image" };
  if (file.size > PHOTO_MAX_FILE_BYTES) return { ok: false, reason: "too-large" };
  let decoded: Decoded;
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
    const photo = fitPhoto((size, quality) => {
      canvas.width = size;
      canvas.height = size;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      decoded.draw(ctx, size);
      return canvas.toDataURL("image/jpeg", quality);
    });
    return photo && isAvatarPhoto(photo) ? { ok: true, photo } : { ok: false, reason: "unreadable" };
  } catch {
    return { ok: false, reason: "unreadable" };
  } finally {
    decoded.close();
  }
}

export function photoErrorMessage(reason: PhotoError) {
  if (reason === "not-image") return "Tệp này không phải ảnh. Bạn chọn một ảnh khác nhé.";
  if (reason === "too-large") return "Ảnh này quá lớn. Bạn chọn ảnh khác nhé.";
  return "Không đọc được ảnh này. Bạn chọn ảnh khác nhé.";
}

/* Saved photo on this phone. */
export function readAvatarPhoto(): string | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const value = localStorage.getItem(PHOTO_KEY);
    return isAvatarPhoto(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveAvatarPhoto(photo: string | null) {
  if (typeof localStorage === "undefined") return;
  try {
    if (photo && isAvatarPhoto(photo)) localStorage.setItem(PHOTO_KEY, photo);
    else localStorage.removeItem(PHOTO_KEY);
  } catch {
    // storage full: keep the system avatar
  }
  window.dispatchEvent(new Event(PHOTO_EVENT));
}

function subscribePhoto(listener: () => void) {
  window.addEventListener(PHOTO_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(PHOTO_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

/**
 * Which picture is shown: the custom photo while one is saved. Choosing a system avatar deletes the saved photo,
 * so the system avatar is shown again (and nothing is sent to chat rooms).
 */
export function useCustomAvatar(): string | null {
  return useSyncExternalStore(subscribePhoto, readAvatarPhoto, () => null);
}

/** Choosing a system avatar: forget the custom photo. */
export function clearCustomPhoto() {
  saveAvatarPhoto(null);
}

/** The avatar to send into a chat room: the custom photo when shown, otherwise the system face for this uid. */
export function roomAvatar(systemFace: string) {
  return readAvatarPhoto() ?? systemFace;
}
