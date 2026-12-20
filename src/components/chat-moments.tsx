"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Ban, Eye, Flag, Globe, Heart, ImagePlus, Lock, MessageCircle, MoreHorizontal, Trash2, Users, X } from "lucide-react";
import { useText } from "@/i18n/locale";
import { photoErrorMessage } from "@/lib/avatar-photo";
import { momentPhotoFromFile } from "@/lib/live/moment-photo";
import type { SocialService } from "@/lib/live/social";
import { COMMENT_MAX, POST_TEXT_MAX, REACTIONS, VISIBILITIES, VISIBILITY_LABEL, VISIBILITY_NOTE, ago, buildFeed, reactionDef, summarizeReactions, type Moment, type MomentComment, type ReactionId, type Visibility } from "@/lib/live/social-logic";
import { ScreenHeader } from "./providers";
import { FOCUS_POST_EVENT, TempleBell } from "./temple-bell";
import { useQueryParam } from "@/lib/query";
import { RoomAvatar } from "./live/room-avatar";
import { RoomGate } from "./live/room-terms";
import { FriendButton, ReportSheet, SheetAction, SocialSheet, Toast, useSocial, type SocialState } from "./chat-social";
import { Offline } from "./chat-friends";

const VIS_ICON = { me: Lock, friends: Users, all: Globe } as const;

/** Khoảnh khắc: real posts. Chỉ mình tôi (author only), Bạn bè (friends), Tất cả (everyone signed in). */
export function MomentsFeed() {
  return (
    <RoomGate>
      <Feed />
    </RoomGate>
  );
}

function Feed() {
  const text = useText();
  const social = useSocial();
  const { svc, friends } = social;
  const [groups, setGroups] = useState<Record<string, Moment[]>>({});
  const [note, setNote] = useState("");
  const friendKey = [...friends].sort().join(",");
  const hiddenKey = [...social.hidden].sort().join(",");
  // Opened from a notification: scroll to that post and highlight it for a moment.
  const focus = useQueryParam("post");
  const [focused, setFocused] = useState<string | null>(null);
  // v35: a notification tapped while this page is already open asks to scroll to its post (even the same post again).
  const [focusRequest, setFocusRequest] = useState<{ pid: string; n: number } | null>(null);
  useEffect(() => {
    const onFocus = (event: Event) => {
      const pid = (event as CustomEvent<string>).detail;
      if (typeof pid === "string" && pid) setFocusRequest((current) => ({ pid, n: (current?.n ?? 0) + 1 }));
    };
    window.addEventListener(FOCUS_POST_EVENT, onFocus);
    return () => window.removeEventListener(FOCUS_POST_EVENT, onFocus);
  }, []);
  const target = focusRequest?.pid ?? focus;
  const targetKey = focusRequest ? focusRequest.n : 0;

  useEffect(() => {
    if (!svc) return;
    return svc.watchFeed(friendKey ? friendKey.split(",") : [], setGroups);
  }, [svc, friendKey]);

  const feed = useMemo(() => (svc ? buildFeed(Object.values(groups), svc.uid, new Set(hiddenKey ? hiddenKey.split(",") : []), new Set(friendKey ? friendKey.split(",") : [])) : []), [groups, svc, hiddenKey, friendKey]);

  const feedIds = feed.map((post) => post.pid).join(",");
  useEffect(() => {
    if (!target || !feedIds.split(",").includes(target)) return;
    const show = window.setTimeout(() => setFocused(target), 0);
    const el = document.querySelector(`[data-post-id="${CSS.escape(target)}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    const id = window.setTimeout(() => setFocused(null), 4000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(id);
    };
  }, [target, targetKey, feedIds]);

  if (social.failed) return <Offline />;

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-20 flex items-center bg-paper/90 backdrop-blur" data-moments-header>
        <div className="min-w-0 flex-1"><ScreenHeader title={text("Khoảnh khắc")} back="/tro-chuyen/" sticky={false} /></div>
        <div className="shrink-0 pt-[max(0.35rem,env(safe-area-inset-top))] pr-3"><TempleBell compact momentsTitle /></div>
      </div>
      {svc ? <Composer svc={svc} social={social} onNote={setNote} /> : <p className="mt-6 text-center text-sm font-bold text-soft">{text("Đang kết nối…")}</p>}
      <ul className="mt-4 space-y-3 px-4" data-feed>
        {svc && feed.length === 0 ? <li className="card p-4 text-sm font-bold text-soft">{text("Chưa có bài nào. Hãy đăng khoảnh khắc đầu tiên nhé!")}</li> : null}
        {svc ? feed.map((post) => <PostCard key={post.pid} post={post} svc={svc} social={social} onNote={setNote} highlight={focused === post.pid} />) : null}
        {svc && target && feed.length > 0 && !feed.some((post) => post.pid === target) ? <li className="px-1 text-sm font-bold text-soft" data-post-missing>{text("Bài này không còn hoặc bạn không xem được.")}</li> : null}
      </ul>
      <Toast note={note} onDone={() => setNote("")} />
    </div>
  );
}

function VisibilityPicker({ value, onChange }: { value: Visibility; onChange: (vis: Visibility) => void }) {
  const text = useText();
  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={text("Ai xem được")}>
      {VISIBILITIES.map((vis) => {
        const Icon = VIS_ICON[vis];
        return (
          <button key={vis} type="button" role="radio" aria-checked={value === vis} data-vis={vis} className={`flex h-11 items-center justify-center gap-1 rounded-full text-xs font-extrabold ${value === vis ? "bg-cinnabar text-white" : "bg-[#f4f1ea]"}`} onClick={() => onChange(vis)}>
            <Icon className="h-4 w-4" aria-hidden />{text(VISIBILITY_LABEL[vis])}
          </button>
        );
      })}
    </div>
  );
}

function Composer({ svc, social, onNote }: { svc: SocialService; social: SocialState; onNote: (note: string) => void }) {
  const text = useText();
  const [draft, setDraft] = useState("");
  const [img, setImg] = useState<string | null>(null);
  const [vis, setVis] = useState<Visibility>("friends");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement | null>(null);

  async function pick(input: File | undefined) {
    if (!input) return;
    setBusy(true);
    const result = await momentPhotoFromFile(input);
    setBusy(false);
    if (result.ok) setImg(result.img);
    else onNote(text(photoErrorMessage(result.reason)));
  }

  async function post() {
    if (busy || (!draft.trim() && !img)) return;
    setBusy(true);
    const sent = { text: draft, img };
    setDraft("");
    setImg(null);
    try {
      await svc.createMoment({ text: sent.text, img: sent.img, vis }, social.me);
      onNote(text("Đã đăng."));
    } catch {
      // give the text back so nothing typed is lost
      setDraft((current) => current || sent.text);
      setImg((current) => current ?? sent.img);
      onNote(text("Chưa đăng được. Kiểm tra mạng rồi thử lại nhé."));
    }
    setBusy(false);
  }

  return (
    <section className="card mx-4 p-4" data-composer>
      <textarea value={draft} maxLength={POST_TEXT_MAX} onChange={(event) => setDraft(event.target.value)} rows={3} placeholder={text("Bạn đang nghĩ gì? Viết bằng tiếng Trung càng tốt!")} className="w-full resize-none rounded-2xl border border-line bg-white p-3 text-sm leading-6" />
      {img ? (
        <div className="relative mt-2">
          {/* v25: show the whole photo (portrait iPhone shots are no longer cropped) */}
          <img src={img} alt="" data-composer-preview className="max-h-80 w-full rounded-2xl border border-line/60 bg-[#f4f1ea] object-contain" />
          <button type="button" data-change-photo className="absolute bottom-2 left-2 flex h-9 items-center gap-1 rounded-full bg-ink/70 px-3 text-xs font-extrabold text-white" onClick={() => file.current?.click()} disabled={busy}><ImagePlus className="h-4 w-4" aria-hidden />{text("Đổi ảnh")}</button>
          <button type="button" className="absolute top-2 right-2 grid h-9 w-9 place-items-center rounded-full bg-ink/70 text-white" aria-label={text("Bỏ ảnh")} onClick={() => setImg(null)}><X className="h-4 w-4" /></button>
        </div>
      ) : null}
      <p className="mt-3 mb-2 text-xs font-extrabold text-soft">{text("Ai xem được")}</p>
      <VisibilityPicker value={vis} onChange={setVis} />
      <p className="mt-2 text-xs text-soft">{text(VISIBILITY_NOTE[vis])}</p>
      <div className="mt-3 flex gap-2">
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={(event) => { void pick(event.target.files?.[0]); event.target.value = ""; }} />
        <button type="button" className="flex h-12 items-center gap-1 rounded-full bg-[#f4f1ea] px-4 text-sm font-extrabold" onClick={() => file.current?.click()} disabled={busy}><ImagePlus className="h-5 w-5" aria-hidden />{text("Ảnh")}</button>
        <button type="button" data-post className="h-12 flex-1 rounded-full bg-cinnabar font-extrabold text-white disabled:opacity-40" disabled={busy || (!draft.trim() && !img)} onClick={() => void post()}>{busy ? text("Đang đăng…") : text("Đăng")}</button>
      </div>
    </section>
  );
}

function PostCard({ post, svc, social, onNote, highlight = false }: { post: Moment; svc: SocialService; social: SocialState; onNote: (note: string) => void; highlight?: boolean }) {
  const text = useText();
  const mine = post.uid === svc.uid;
  const [reactions, setReactions] = useState<Record<string, ReactionId>>({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const [hoveredReaction, setHoveredReaction] = useState<ReactionId | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);
  const [comments, setComments] = useState<MomentComment[]>([]);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [sheet, setSheet] = useState<null | "menu" | "vis" | "report" | { comment: MomentComment } | { reportComment: MomentComment }>(null);

  useEffect(() => svc.watchMomentExtras(post, (nextReactions, nextComments) => {
    setReactions(nextReactions);
    setComments(nextComments);
  }), [svc, post.uid, post.pid, post.vis]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const visibleComments = comments.filter((comment) => comment.uid === svc.uid || !social.hidden.has(comment.uid));
  const myReaction = reactions[svc.uid] ?? null;
  const myDef = reactionDef(myReaction);
  const summary = summarizeReactions(reactions);

  function chooseReaction(id: ReactionId | null) {
    setPickerOpen(false);
    setHoveredReaction(null);
    void svc.setMomentReaction(post, id).catch(() => onNote(text("Chưa lưu được. Kiểm tra mạng rồi thử lại nhé.")));
  }

  function hitReactionAt(clientX: number, clientY: number): ReactionId | null {
    const el = document.elementFromPoint(clientX, clientY);
    const hit = el?.closest<HTMLElement>("[data-reaction-id]");
    const id = hit?.dataset.reactionId as ReactionId | undefined;
    return id ?? null;
  }

  function onLikePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button && event.button !== 0) return;
    longPressedRef.current = false;
    if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      setPickerOpen(true);
      setHoveredReaction("like");
    }, 350);
  }

  function onLikePointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (!pickerOpen) return;
    const hit = hitReactionAt(event.clientX, event.clientY);
    if (hit) setHoveredReaction(hit);
  }

  function onLikePointerUp(event: PointerEvent<HTMLButtonElement>) {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (longPressedRef.current) {
      const hit = hitReactionAt(event.clientX, event.clientY) ?? hoveredReaction;
      if (hit) chooseReaction(hit);
      longPressedRef.current = false;
      return;
    }
  }

  function onLikePointerCancel() {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    longPressedRef.current = false;
  }
  const when = ago(post.at, now);
  const VisIcon = VIS_ICON[post.vis];

  async function comment() {
    if (!draft.trim()) return;
    const sent = draft;
    setDraft("");
    try {
      await svc.addComment(post, sent, social.me);
    } catch {
      setDraft((current) => current || sent);
      onNote(text("Chưa gửi được. Kiểm tra mạng rồi thử lại nhé."));
    }
  }

  return (
    <li className={`card p-4 transition-shadow ${highlight ? "ring-4 ring-[#f6c945]" : ""}`} data-post-id={post.pid} data-post-vis={post.vis} data-highlight={highlight ? "1" : undefined}>
      <div className="flex items-center gap-2">
        <RoomAvatar uid={post.uid} face={post.face} photo={post.photo} size={40} label={post.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-extrabold" translate={mine ? undefined : "no"} data-no-translate={mine ? undefined : ""}>{mine ? text("Bạn") : post.name}</p>
          <p className="flex items-center gap-1 text-xs font-bold text-soft">
            <VisIcon className="h-3.5 w-3.5" aria-hidden />{text(VISIBILITY_LABEL[post.vis])} · {when.unit === "vừa xong" ? text("vừa xong") : `${when.n} ${text(when.unit)}`}
          </p>
        </div>
        <button type="button" className="grid h-10 w-10 place-items-center rounded-full bg-[#f4f1ea]" aria-label={text("Thêm")} onClick={() => setSheet("menu")}><MoreHorizontal className="h-5 w-5" /></button>
      </div>
      {post.text ? <p className="mt-2 whitespace-pre-wrap break-words text-base leading-7" translate="no" data-no-translate>{post.text}</p> : null}
      {post.img ? <img src={post.img} alt="" loading="lazy" className="mt-2 max-h-96 w-full rounded-2xl bg-[#f4f1ea] object-contain" /> : null}
      {summary.total > 0 ? (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs font-bold text-soft" data-reaction-summary>
          <span className="inline-flex items-center -space-x-1">
            {summary.top.map((id) => {
              const def = reactionDef(id);
              return def ? <span key={id} className="inline-grid h-5 w-5 place-items-center rounded-full bg-[#fff8f3] text-[13px] ring-1 ring-white">{def.emoji}</span> : null;
            })}
          </span>
          <span>{summary.total}</span>
        </div>
      ) : null}
      <div className="relative mt-3 flex items-center gap-4">
        {pickerOpen ? (
          <div
            role="toolbar"
            aria-label={text("Chọn cảm xúc")}
            data-reaction-picker
            className="absolute bottom-full left-0 z-30 mb-2 flex flex-col items-start gap-1"
            style={{ WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none" }}
          >
            <div className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 shadow-xl ring-1 ring-black/10">
              {REACTIONS.map((item) => {
                const active = hoveredReaction === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-reaction-id={item.id}
                    aria-label={text(item.label)}
                    title={text(item.label)}
                    onClick={() => chooseReaction(item.id)}
                    className={`grid h-10 w-10 select-none place-items-center rounded-full text-2xl transition-transform ${active ? "-translate-y-1.5 scale-125 bg-[#fff3e8]" : "hover:-translate-y-1 hover:scale-115"}`}
                    style={{ WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none" }}
                  >
                    {item.emoji}
                  </button>
                );
              })}
            </div>
            <span className="rounded-full bg-ink/80 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
              {hoveredReaction ? text(reactionDef(hoveredReaction)?.label ?? "Thích") : text("Trượt ngón tay để chọn")}
            </span>
          </div>
        ) : null}
        <button
          type="button"
          data-like
          aria-pressed={Boolean(myReaction)}
          className="flex select-none items-center gap-1.5 rounded-full px-1 py-0.5 text-sm font-extrabold"
          style={{
            color: myDef ? myDef.color : undefined,
            WebkitUserSelect: "none",
            userSelect: "none",
            WebkitTouchCallout: "none",
            touchAction: "manipulation",
          }}
          onContextMenu={(event) => event.preventDefault()}
          onPointerDown={onLikePointerDown}
          onPointerMove={onLikePointerMove}
          onPointerUp={onLikePointerUp}
          onPointerCancel={onLikePointerCancel}
          onClick={() => {
            if (pickerOpen) return;
            chooseReaction(myReaction ? null : "like");
          }}
        >
          {myDef ? (
            <span className="text-base leading-none" aria-hidden>{myDef.emoji}</span>
          ) : (
            <Heart className="h-5 w-5 text-soft" aria-hidden />
          )}
          <span className={myDef ? "" : "text-soft"}>{myDef ? text(myDef.label) : text("Thích")}</span>
          {summary.total > 0 ? <span className="text-soft">· {summary.total}</span> : null}
        </button>
        <button type="button" data-comments className="flex items-center gap-1 text-sm font-extrabold text-soft" onClick={() => setOpen(!open)}>
          <MessageCircle className="h-5 w-5" aria-hidden />{text("Bình luận")} · {visibleComments.length}
        </button>
      </div>
      {open ? (
        <div className="mt-3 space-y-2">
          {visibleComments.map((item) => (
            <button key={item.id} type="button" className="block w-full rounded-2xl bg-[#f8f5ef] px-3 py-2 text-left text-sm" onClick={() => setSheet({ comment: item })}>
              <span className="font-extrabold" translate={item.uid === svc.uid ? undefined : "no"} data-no-translate={item.uid === svc.uid ? undefined : ""}>{item.uid === svc.uid ? text("Bạn") : item.name}: </span>
              <span className="break-words" translate="no" data-no-translate>{item.text}</span>
            </button>
          ))}
          <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); void comment(); }}>
            <input value={draft} maxLength={COMMENT_MAX} onChange={(event) => setDraft(event.target.value)} placeholder={text("Viết bình luận")} className="h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm" />
            <button type="submit" className="h-11 rounded-full bg-[#3b82f6] px-4 text-sm font-extrabold text-white disabled:opacity-40" disabled={!draft.trim()}>{text("Gửi")}</button>
          </form>
        </div>
      ) : null}

      {sheet === "menu" ? (
        <SocialSheet title={mine ? text("Bài của bạn") : post.name} noTranslateTitle={!mine} onClose={() => setSheet(null)}>
          {mine ? (
            <>
              <SheetAction onClick={() => setSheet("vis")}><Eye className="h-5 w-5" />{text("Đổi người xem")}</SheetAction>
              <SheetAction danger onClick={() => { setSheet(null); void svc.deleteMoment(post).then(() => onNote(text("Đã xóa bài."))).catch(() => onNote(text("Chưa xóa được."))); }}><Trash2 className="h-5 w-5" />{text("Xóa bài")}</SheetAction>
            </>
          ) : (
            <>
              <FriendButton uid={post.uid} name={post.name} onNote={onNote} />
              <SheetAction onClick={() => setSheet("report")}><Flag className="h-5 w-5" />{text("Báo cáo bài này")}</SheetAction>
              <SheetAction danger onClick={() => { setSheet(null); void svc.block(post.uid, post.name).then(() => onNote(text("Đã chặn. Hai bạn sẽ không thấy bài, bình luận và tin nhắn của nhau nữa."))).catch(() => undefined); }}><Ban className="h-5 w-5" />{text("Chặn người này")}</SheetAction>
            </>
          )}
        </SocialSheet>
      ) : null}
      {sheet === "vis" ? (
        <SocialSheet title={text("Ai xem được")} onClose={() => setSheet(null)}>
          <VisibilityPicker value={post.vis} onChange={(vis) => { setSheet(null); void svc.setVisibility(post, vis).then(() => onNote(text("Đã đổi: {label}", { label: text(VISIBILITY_LABEL[vis]) }))).catch(() => onNote(text("Chưa lưu được. Kiểm tra mạng rồi thử lại nhé."))); }} />
        </SocialSheet>
      ) : null}
      {sheet === "report" ? (
        <ReportSheet title={text("Báo cáo bài này")} onClose={() => setSheet(null)} onReport={async (reason) => {
          await svc.report(reason, post.uid, `moment:${post.uid}:${post.pid}`, post.name, post.text ?? "").catch(() => undefined);
          setSheet(null);
          onNote(text("Cảm ơn bạn. Chúng tôi sẽ xem báo cáo trong vòng 24 giờ."));
        }} />
      ) : null}
      {sheet && typeof sheet === "object" && "comment" in sheet ? (
        <SocialSheet title={text("Bình luận")} onClose={() => setSheet(null)}>
          <p className="rounded-2xl bg-[#f4f1ea] p-3 text-left text-sm">{sheet.comment.text}</p>
          {sheet.comment.uid === svc.uid || mine ? (
            <SheetAction danger onClick={() => { const id = sheet.comment.id; setSheet(null); void svc.deleteComment(post, id).catch(() => onNote(text("Chưa xóa được."))); }}><Trash2 className="h-5 w-5" />{text("Xóa bình luận")}</SheetAction>
          ) : null}
          {sheet.comment.uid !== svc.uid ? (
            <>
              <SheetAction onClick={() => setSheet({ reportComment: sheet.comment })}><Flag className="h-5 w-5" />{text("Báo cáo bình luận")}</SheetAction>
              <SheetAction danger onClick={() => { const who = sheet.comment; setSheet(null); void svc.block(who.uid, who.name).then(() => onNote(text("Đã chặn. Hai bạn sẽ không thấy bài, bình luận và tin nhắn của nhau nữa."))).catch(() => undefined); }}><Ban className="h-5 w-5" />{text("Chặn người này")}</SheetAction>
            </>
          ) : null}
        </SocialSheet>
      ) : null}
      {sheet && typeof sheet === "object" && "reportComment" in sheet ? (
        <ReportSheet title={text("Báo cáo bình luận")} onClose={() => setSheet(null)} onReport={async (reason) => {
          const item = sheet.reportComment;
          await svc.report(reason, item.uid, `comment:${post.uid}:${post.pid}:${item.id}`, item.name, item.text).catch(() => undefined);
          setSheet(null);
          onNote(text("Cảm ơn bạn. Chúng tôi sẽ xem báo cáo trong vòng 24 giờ."));
        }} />
      ) : null}
    </li>
  );
}
