"use client";

import type { FaceId } from "@/lib/chat-script";
import { isAvatarPhoto } from "@/lib/avatar-photo";
import { faceFor } from "@/lib/live/logic";
import { ChatFace } from "../chat-face";

const FACE_IDS: FaceId[] = ["dragon", "fox", "panda", "rabbit", "cat", "owl", "bear"];

/** A room participant: their custom photo when they shared one, otherwise their system chat face. */
export function RoomAvatar({ uid, face, photo, size, crown = false, label }: { uid: string; face?: string; photo?: string; size: number; crown?: boolean; label?: string }) {
  if (isAvatarPhoto(photo)) {
    return (
      <span className="relative inline-grid place-items-center" style={{ width: size, height: size }} translate="no" data-no-translate>
        <img src={photo} alt={label ?? ""} className="h-full w-full rounded-full object-cover" />
        {crown ? <span className="absolute -top-2 -right-1 text-sm" aria-hidden>👑</span> : null}
      </span>
    );
  }
  const system = (FACE_IDS.includes(face as FaceId) ? face : faceFor(uid)) as FaceId;
  return <ChatFace face={system} size={size} crown={crown} label={label} />;
}
