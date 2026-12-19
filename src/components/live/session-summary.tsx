"use client";

import { useEffect, useState } from "react";
import { Heart, UserCheck, UserPlus } from "lucide-react";
import { useText } from "@/i18n/locale";
import type { Participant } from "@/lib/live/logic";
import type { RoomService, SocialStats } from "@/lib/live/service";
import { RoomAvatar } from "./room-avatar";
import { FriendButton } from "../chat-social";

const EMPTY: SocialStats = { likes: 0, followers: 0, liked: false, following: false };

/** Shown to everyone when the room's time runs out: who was in the session, with Like and Follow (saved in Firebase). */
export function SessionSummary({ svc, title, people, onDone }: { svc: RoomService; title: string; people: Participant[]; onDone: () => void }) {
  const text = useText();
  const [stats, setStats] = useState<Record<string, SocialStats>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    let alive = true;
    void Promise.all(people.map(async (person) => [person.uid, await svc.socialStats(person.uid).catch(() => EMPTY)] as const)).then((rows) => {
      if (alive) setStats(Object.fromEntries(rows));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [svc]);

  async function toggle(uid: string, kind: "like" | "follow") {
    if (busy) return;
    const current = stats[uid] ?? EMPTY;
    setBusy(`${uid}:${kind}`);
    try {
      if (kind === "like") {
        await svc.setLike(uid, !current.liked);
        setStats((all) => ({ ...all, [uid]: { ...current, liked: !current.liked, likes: Math.max(0, current.likes + (current.liked ? -1 : 1)) } }));
      } else {
        await svc.setFollow(uid, !current.following);
        setStats((all) => ({ ...all, [uid]: { ...current, following: !current.following, followers: Math.max(0, current.followers + (current.following ? -1 : 1)) } }));
      }
    } catch {
      setNote(text("Chưa lưu được. Kiểm tra mạng rồi thử lại nhé."));
    }
    setBusy(null);
  }

  return (
    <div className="min-h-[100dvh] bg-[#fff8f3] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="card p-5 text-center">
        <p className="text-4xl" aria-hidden>⏰</p>
        <h1 className="mt-2 text-2xl font-extrabold">{text("Hết giờ! Phòng đã đóng")}</h1>
        <p className="mt-1 truncate text-sm font-bold text-soft" translate="no" data-no-translate>{title}</p>
        <p className="mt-2 text-sm text-soft">{text("Cảm ơn bạn đã luyện nói. Bấm Thích, Theo dõi hoặc Kết bạn với những bạn vừa nói chuyện cùng nhé!")}</p>
      </div>

      <h2 className="mt-5 font-extrabold">{text("Những người trong phòng ({n})", { n: people.length })}</h2>
      <ul className="mt-3 space-y-3">
        {people.length === 0 ? <li className="card p-4 text-sm font-bold text-soft">{text("Lần này chỉ có mình bạn trong phòng.")}</li> : null}
        {people.map((person) => {
          const stat = stats[person.uid] ?? EMPTY;
          return (
            <li key={person.uid} className="card p-3">
              <div className="flex items-center gap-3">
              <RoomAvatar uid={person.uid} face={person.face} photo={person.photo} size={48} label={person.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold" translate="no" data-no-translate>{person.name}</p>
                <p className="text-xs font-bold text-soft">{text("{likes} lượt thích · {followers} người theo dõi", { likes: stat.likes, followers: stat.followers })}</p>
              </div>
              <button type="button" disabled={busy !== null} aria-pressed={stat.liked} className={`flex h-10 items-center gap-1 rounded-full px-3 text-xs font-extrabold disabled:opacity-60 ${stat.liked ? "bg-[#ffe4f1] text-[#d9468f]" : "bg-[#f4f1ea]"}`} onClick={() => void toggle(person.uid, "like")}>
                <Heart className={`h-4 w-4 ${stat.liked ? "fill-current" : ""}`} aria-hidden />{stat.liked ? text("Đã thích") : text("Thích")}
              </button>
              <button type="button" disabled={busy !== null} aria-pressed={stat.following} className={`flex h-10 items-center gap-1 rounded-full px-3 text-xs font-extrabold disabled:opacity-60 ${stat.following ? "bg-jade text-white" : "bg-[#3b82f6] text-white"}`} onClick={() => void toggle(person.uid, "follow")}>
                {stat.following ? <UserCheck className="h-4 w-4" aria-hidden /> : <UserPlus className="h-4 w-4" aria-hidden />}{stat.following ? text("Đang theo dõi") : text("Theo dõi")}
              </button>
              </div>
              <div className="mt-2"><FriendButton uid={person.uid} name={person.name} onNote={setNote} /></div>
            </li>
          );
        })}
      </ul>

      <button type="button" className="mt-6 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white" onClick={onDone}>{text("Về sảnh phòng")}</button>
      {note ? <p className="fixed inset-x-4 bottom-24 z-30 mx-auto max-w-sm rounded-2xl bg-ink px-4 py-3 text-center text-sm font-bold text-white" role="status">{note}</p> : null}
    </div>
  );
}
