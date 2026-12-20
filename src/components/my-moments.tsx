"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, Globe, Lock, MessageCircle, Sparkles, Trash2, Users } from "lucide-react";
import { useLocale, useText } from "@/i18n/locale";
import { LIVE_ROOMS_READY } from "@/lib/live/config";
import { socialService } from "@/lib/live/client";
import type { SocialService } from "@/lib/live/social";
import { VISIBILITIES, VISIBILITY_LABEL, reactionDef, summarizeReactions, type Moment, type MomentComment, type ReactionId, type Visibility } from "@/lib/live/social-logic";

const VIS_ICON = { me: Lock, friends: Users, all: Globe } as const;
const VIS_PILL: Record<Visibility, string> = {
  all: "bg-[#e6f4ff] text-[#1d6fb8]",
  friends: "bg-[#e8f0ff] text-[#3b5bdb]",
  me: "bg-[#f1ece4] text-[#7a6450]",
};

/** Follows every post I wrote (all three visibilities). Starts only when the Khoảnh khắc features are available. */
function useMyMoments() {
  const [svc, setSvc] = useState<SocialService | null>(null);
  const [posts, setPosts] = useState<Moment[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!LIVE_ROOMS_READY) return;
    let alive = true;
    let stop: (() => void) | null = null;
    socialService().then((service) => {
      if (!alive) return;
      setSvc(service);
      stop = service.watchMyMoments(setPosts);
    }).catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      stop?.();
    };
  }, []);
  return { svc, posts, failed };
}

function whenLabel(at: number, now: number, locale: string, text: (s: string, v?: Record<string, string | number>) => string) {
  const date = new Date(at);
  const today = new Date(now);
  const dayMs = 86_400_000;
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(today) - startOf(date)) / dayMs);
  const time = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : locale, { hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
  if (days <= 0) return text("Hôm nay · {time}", { time });
  if (days === 1) return text("Hôm qua");
  if (days < 7) return text("{n} ngày trước", { n: days });
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

/** v35: "Khoảnh khắc của tôi" card on Cá nhân (/toi/), opens the list of all my posts. */
export function MyMomentsCard() {
  const text = useText();
  const { posts } = useMyMoments();
  const [open, setOpen] = useState(false);
  if (!LIVE_ROOMS_READY) return null;
  const n = posts?.length ?? 0;
  const subtitle = posts === null
    ? text("Xem lại bài đã đăng · đổi quyền xem hoặc gỡ bài")
    : n === 0
      ? text("Bạn chưa đăng bài nào · đăng khoảnh khắc đầu tiên nhé!")
      : n === 1
        ? text("Xem lại 1 bài đã đăng · đổi quyền xem hoặc gỡ bài")
        : text("Xem lại {n} bài đã đăng · đổi quyền xem hoặc gỡ bài", { n });
  return (
    <>
      <button
        type="button"
        data-my-moments-card
        data-my-moments-count={posts === null ? "" : n}
        onClick={() => setOpen(true)}
        className="mt-4 flex w-full items-center gap-3 rounded-3xl border border-[#f3d3bf] bg-white px-4 py-3 text-left shadow-sm active:scale-[0.99]"
      >
        <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#b07cff] to-[#f472b6] text-white shadow-sm">
          <Sparkles className="h-6 w-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-extrabold leading-tight">{text("Khoảnh khắc của tôi")}</span>
          <span className="mt-0.5 block text-sm leading-5 font-bold text-soft">{subtitle}</span>
        </span>
        <ChevronRight className="h-6 w-6 shrink-0 text-soft rtl:rotate-180" aria-hidden />
      </button>
      {open ? <MyMomentsScreen onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function MyMomentsScreen({ onClose }: { onClose: () => void }) {
  const text = useText();
  const { svc, posts, failed } = useMyMoments();
  const [note, setNote] = useState("");

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(() => setNote(""), 2200);
    return () => window.clearTimeout(id);
  }, [note]);

  const count = posts?.length ?? 0;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-paper" role="dialog" aria-modal="true" aria-label={text("Khoảnh khắc của tôi")} data-my-moments>
      <div className="mx-auto min-h-full w-full max-w-[480px] pb-10">
        <header className="sticky top-0 z-10 flex items-center gap-2 bg-paper/90 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur">
          <button type="button" data-my-moments-back className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-sm" aria-label={text("Quay lại")} onClick={onClose}>
            <ChevronLeft className="h-7 w-7 rtl:rotate-180" strokeWidth={2.6} />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-2xl font-extrabold">{text("Khoảnh khắc của tôi")}</h1>
          {posts ? (
            <span className="shrink-0 text-base font-extrabold text-[#0f9d8a]" data-my-moments-total>
              {count === 1 ? text("1 bài") : text("{n} bài", { n: count })}
            </span>
          ) : null}
        </header>

        {failed ? <p className="mx-4 mt-6 rounded-3xl bg-white p-4 text-sm font-bold text-soft">{text("Chưa kết nối được. Kiểm tra mạng rồi thử lại nhé.")}</p> : null}
        {!failed && (!svc || posts === null) ? <p className="mt-8 text-center text-sm font-bold text-soft">{text("Đang kết nối…")}</p> : null}

        {svc && posts && posts.length === 0 ? (
          <div className="mx-4 mt-8 rounded-3xl bg-white px-5 py-8 text-center shadow-sm" data-my-moments-empty>
            <span aria-hidden className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-[#b07cff] to-[#f472b6] text-white"><Sparkles className="h-8 w-8" /></span>
            <p className="mt-3 text-lg font-extrabold">{text("Bạn chưa đăng Khoảnh khắc nào.")}</p>
            <p className="mt-1 text-sm leading-6 text-soft">{text("Đăng ảnh hoặc vài dòng để lưu lại khoảnh khắc học tiếng Trung của bạn.")}</p>
            <Link href="/tro-chuyen/khoanh-khac/" className="mt-4 inline-flex h-12 items-center rounded-full bg-cinnabar px-6 font-extrabold text-white">{text("Đăng khoảnh khắc đầu tiên")}</Link>
          </div>
        ) : null}

        {svc && posts && posts.length > 0 ? (
          <ul className="mt-2 space-y-3 px-4" data-my-moments-list>
            {posts.map((post) => <MyMomentCard key={post.pid} post={post} svc={svc} onNote={setNote} />)}
          </ul>
        ) : null}
      </div>
      {note ? (
        <div className="pointer-events-none fixed bottom-10 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-gold" role="status">{note}</div>
      ) : null}
    </div>
  );
}

function MyMomentCard({ post, svc, onNote }: { post: Moment; svc: SocialService; onNote: (note: string) => void }) {
  const text = useText();
  const locale = useLocale();
  const [reactions, setReactions] = useState<Record<string, ReactionId>>({});
  const [comments, setComments] = useState<MomentComment[]>([]);
  const [panel, setPanel] = useState<null | "vis" | "delete">(null);
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => Date.now());

  useEffect(() => svc.watchMomentExtras(post, (nextReactions, nextComments) => {
    setReactions(nextReactions);
    setComments(nextComments);
  }), [svc, post.uid, post.pid, post.vis]); // eslint-disable-line react-hooks/exhaustive-deps

  const summary = summarizeReactions(reactions);
  const VisIcon = VIS_ICON[post.vis];
  const href = "/tro-chuyen/khoanh-khac/?post=" + encodeURIComponent(post.pid);

  async function changeVisibility(vis: Visibility) {
    if (busy) return;
    setBusy(true);
    try {
      const fresh = (await svc.freshOwnMoment(post)) ?? post;
      await svc.setVisibility(fresh, vis);
      setPanel(null);
      onNote(text("Đã đổi: {label}", { label: text(VISIBILITY_LABEL[vis]) }));
    } catch {
      onNote(text("Chưa lưu được. Kiểm tra mạng rồi thử lại nhé."));
    }
    setBusy(false);
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    try {
      const fresh = (await svc.freshOwnMoment(post)) ?? post;
      await svc.deleteMoment(fresh);
      onNote(text("Đã xóa bài."));
    } catch {
      onNote(text("Chưa xóa được."));
    }
    setBusy(false);
  }

  return (
    <li className="rounded-3xl border border-[#f1e0d0] bg-white p-4 shadow-sm" data-my-post={post.pid} data-my-post-vis={post.vis}>
      <div className="flex items-center justify-between gap-2">
        <span className={"inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold " + VIS_PILL[post.vis]}>
          <VisIcon className="h-3.5 w-3.5" aria-hidden />{text(VISIBILITY_LABEL[post.vis])}
        </span>
        <span className="text-sm font-bold text-soft">{whenLabel(post.at, now, locale, text)}</span>
      </div>
      <Link href={href} className="mt-3 flex items-start gap-3" data-my-post-open aria-label={text("Xem bài viết")}>
        {post.img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.img} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-2xl bg-[#f4f1ea] object-cover" />
        ) : (
          <span aria-hidden className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-[#fbf3e8] text-3xl">📝</span>
        )}
        <span className="min-w-0 flex-1">
          {post.text ? <span className="line-clamp-3 block whitespace-pre-wrap break-words text-base leading-6 font-extrabold" translate="no" data-no-translate>{post.text}</span> : null}
          {post.vis === "me" && summary.total === 0 && comments.length === 0 ? (
            <span className="mt-1 block text-sm font-bold text-soft">{text("Chỉ mình bạn nhìn thấy bài này")}</span>
          ) : (
            <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold text-soft">
              {summary.total > 0 ? (
                <span className="inline-flex items-center gap-1">
                  <span className="inline-flex items-center -space-x-0.5">
                    {summary.top.map((id) => <span key={id} aria-label={text(reactionDef(id)?.label ?? "Thích")}>{reactionDef(id)?.emoji}</span>)}
                  </span>
                  {summary.total}
                </span>
              ) : null}
              {summary.total > 0 && comments.length > 0 ? <span aria-hidden>·</span> : null}
              {comments.length > 0 ? (
                <span className="inline-flex items-center gap-1"><MessageCircle className="h-4 w-4" aria-hidden />{comments.length === 1 ? text("1 bình luận") : text("{n} bình luận", { n: comments.length })}</span>
              ) : null}
              {summary.total === 0 && comments.length === 0 ? <span>{text("Chưa có lượt cảm xúc hay bình luận")}</span> : null}
            </span>
          )}
        </span>
      </Link>

      {panel === "vis" ? (
        <div className="mt-3 rounded-2xl bg-[#fbf6ee] p-2" data-my-vis-picker role="radiogroup" aria-label={text("Đổi quyền xem")}>
          <div className="grid grid-cols-3 gap-2">
            {VISIBILITIES.map((vis) => {
              const Icon = VIS_ICON[vis];
              return (
                <button key={vis} type="button" role="radio" aria-checked={post.vis === vis} data-my-vis={vis} disabled={busy}
                  className={"flex h-11 items-center justify-center gap-1 rounded-full text-xs font-extrabold " + (post.vis === vis ? "bg-cinnabar text-white" : "bg-white")}
                  onClick={() => (post.vis === vis ? setPanel(null) : void changeVisibility(vis))}>
                  <Icon className="h-4 w-4" aria-hidden />{text(VISIBILITY_LABEL[vis])}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {panel === "delete" ? (
        <div className="mt-3 rounded-2xl bg-[#fff1ee] p-3" data-my-delete-confirm role="alertdialog" aria-label={text("Xóa bài này?")}>
          <p className="text-sm font-extrabold">{text("Xóa bài này?")}</p>
          <p className="mt-0.5 text-xs font-bold text-soft">{text("Bài sẽ bị gỡ khỏi Khoảnh khắc và không xem lại được.")}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" className="h-11 rounded-full bg-white font-extrabold" onClick={() => setPanel(null)} disabled={busy}>{text("Hủy")}</button>
            <button type="button" data-my-delete-yes className="h-11 rounded-full bg-[#e23d2b] font-extrabold text-white disabled:opacity-50" onClick={() => void remove()} disabled={busy}>{text("Xóa")}</button>
          </div>
        </div>
      ) : null}

      {panel === null ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" data-my-change-vis className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#f4f1ea] text-sm font-extrabold" onClick={() => setPanel("vis")}>
            <Eye className="h-4 w-4" aria-hidden />{text("Đổi quyền xem")}
          </button>
          <button type="button" data-my-delete className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#fdecea] text-sm font-extrabold text-[#d3352a]" onClick={() => setPanel("delete")}>
            <Trash2 className="h-4 w-4" aria-hidden />{text("Gỡ / Xóa bài")}
          </button>
        </div>
      ) : null}
    </li>
  );
}

