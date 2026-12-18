"use client";

import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { useText } from "@/i18n/locale";
import { clearCustomPhoto, photoErrorMessage, photoFromFile, saveAvatarPhoto, useCustomAvatar } from "@/lib/avatar-photo";
import { SYSTEM_AVATARS, systemAvatar } from "@/lib/system-avatars";

/** Built-in system avatars plus "Chọn ảnh từ thư viện" (photo library). Used on first launch and on Cá nhân. */
export function AvatarPicker({ avatar, onPickSystem, preview = false, stacked = false }: { avatar: string; onPickSystem: (id: string) => void; preview?: boolean; stacked?: boolean }) {
  const text = useText();
  const photo = useCustomAvatar();
  const current = systemAvatar(avatar).id;
  const input = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    const result = await photoFromFile(file);
    if (result.ok) saveAvatarPhoto(result.photo);
    else setError(text(photoErrorMessage(result.reason)));
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  const avatarButtons = SYSTEM_AVATARS.map((item) => (
    <button
      key={item.id}
      type="button"
      className={`grid h-12 w-12 place-items-center overflow-hidden rounded-full bg-white ${!photo && item.id === current ? "ring-2 ring-cinnabar" : ""}`}
      aria-pressed={!photo && item.id === current}
      onClick={() => {
        clearCustomPhoto();
        onPickSystem(item.id);
      }}
      aria-label={text(item.label)}
    >
      <img src={item.src} alt="" className="h-full w-full rounded-full object-cover" draggable={false} />
    </button>
  ));

  return (
    <div>
      {preview ? (
        <div className="mb-2 flex items-center gap-3">
          <AvatarImage photo={photo} avatar={avatar} size={72} />
        </div>
      ) : null}
      <div className={stacked ? "flex flex-col items-start gap-3" : "flex flex-wrap items-center gap-2"}>
        {stacked ? <div className="flex flex-wrap items-center gap-2.5">{avatarButtons}</div> : avatarButtons}
        <button
          type="button"
          disabled={busy}
          className={`flex h-11 items-center gap-2 ${stacked ? "rounded-full px-4" : "rounded-2xl px-3"} bg-white text-sm font-extrabold text-cinnabar disabled:opacity-60 ${photo ? "ring-2 ring-cinnabar" : ""}`}
          onClick={() => input.current?.click()}
        >
          {photo ? (
            <img src={photo} alt="" className="h-8 w-8 rounded-full object-cover" />
          ) : (
            <ImagePlus className="h-5 w-5" aria-hidden />
          )}
          {busy ? text("Đang xử lý ảnh...") : text("Chọn ảnh từ thư viện")}
        </button>
        <input ref={input} type="file" accept="image/*" className="hidden" aria-label={text("Chọn ảnh từ thư viện")} onChange={(event) => void onFile(event.target.files?.[0])} />
      </div>
      {photo ? (
        <button type="button" className="mt-2 text-xs font-extrabold text-soft underline" onClick={() => clearCustomPhoto()}>{text("Bỏ ảnh, dùng avatar có sẵn")}</button>
      ) : null}
      {error ? <p className="mt-2 text-sm font-bold text-cinnabar" role="alert">{error}</p> : null}
    </div>
  );
}

/** Round avatar: the custom photo when there is one, otherwise the system avatar picture. */
export function AvatarImage({ photo, avatar, size, className = "" }: { photo: string | null; avatar: string; size: number; className?: string }) {
  const system = systemAvatar(avatar);
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-white shadow-sm ${className}`} style={{ width: size, height: size, fontSize: Math.round(size * 0.45) }} aria-hidden>
      {photo ? (
        <img src={photo} alt="" className="h-full w-full rounded-full object-cover" />
      ) : (
        <img src={system.src} alt="" className="h-full w-full rounded-full object-cover" draggable={false} />
      )}
    </span>
  );
}
