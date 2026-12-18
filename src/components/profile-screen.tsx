"use client";

import { AvatarImage, AvatarPicker } from "./avatar-picker";
import { useCustomAvatar } from "@/lib/avatar-photo";
import { systemAvatar } from "@/lib/system-avatars";

import { XU_UNLOCK } from "@/lib/unlock";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Pencil, Volume2, VolumeX } from "lucide-react";
import { rankFor } from "@/lib/economy";
import { recentDays, studyMinutesToday, studyMinutesTotal, wordsLearned } from "@/lib/learn";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { useLearning } from "./providers";
import { useLocale, useText } from "@/i18n/locale";
import { LanguagePicker } from "./language-picker";
import { AccountBackupCard } from "./account-backup-card";
import { ReminderCorner } from "./reminder-corner";
import { countryForLanguage, flagEmoji } from "@/lib/countries";
import { Button } from "./ui/button";
import { useDiamonds } from "@/lib/diamonds";
import { useProfilePrivacy } from "@/lib/profile-privacy";
import { studyLevelOf } from "@/lib/rank";
import { RankOverviewGrid, StudyRankPill } from "./rank-badges";
import { LIVE_ROOMS_READY } from "@/lib/live/config";
import { socialService } from "@/lib/live/client";
import { faceFor } from "@/lib/live/logic";
import { roomAvatar } from "@/lib/avatar-photo";

/**
 * v22: streamlined Cá nhân. The name is edited inline from the header (tap the name or the pencil),
 * Tài khoản & Sao lưu sits right under the avatar picker and collapses to one row once linked,
 * then Gói học, the stats, and a collapsed-by-default Hạng học tập & VIP card.
 */
export function ProfileScreen() {
  const text = useText();
  const locale = useLocale();
  const { progress, level, premium, today, setName, setMuted, setAvatar, resetProgress, revokeMock, entitlement } = useLearning();
  const [confirm, setConfirm] = useState(false);
  const days = recentDays(today, progress.activeDates, 7, locale);

  const rank = rankFor(progress.xuEarned);
  const learned = wordsLearned(progress);
  const minutes = studyMinutesToday(progress, today);
  const totalMinutes = studyMinutesTotal(progress);
  const avatar = systemAvatar(progress.avatar);
  const photo = useCustomAvatar();
  const known = Object.values(progress.words).filter((word) => word.known).length;
  const chars = Object.keys(progress.chars).length;
  const speaks = Object.keys(progress.speakingBest).length;
  const diamonds = useDiamonds();
  const privacy = useProfilePrivacy();
  const studyLevel = studyLevelOf(progress);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(progress.name);
  const nameInput = useRef<HTMLInputElement | null>(null);
  const skipBlur = useRef(false);
  const [rankOpen, setRankOpen] = useState(false);

  useEffect(() => {
    if (editingName) {
      nameInput.current?.focus();
      nameInput.current?.select();
    }
  }, [editingName]);

  function startEditName() {
    setDraftName(progress.name);
    setEditingName(true);
  }

  function saveName() {
    if (!editingName) return;
    setName(draftName);
    setEditingName(false);
  }

  function syncPrivacyToCloud(nextHideLevel: boolean, nextHideStudy: boolean) {
    if (!LIVE_ROOMS_READY) return;
    void socialService().then((svc) => svc.saveProfile({
      name: progress.name,
      face: faceFor(svc.uid),
      photo: roomAvatar(faceFor(svc.uid)),
      level: studyLevel,
      studyMin: totalMinutes,
      vip: diamonds.vip,
      hideLevel: nextHideLevel,
      hideStudy: nextHideStudy,
    })).catch(() => undefined);
  }

  return (
    <div className="relative px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <ReminderCorner />
      <div className="flex items-center gap-3 pr-24">
        <span className="relative grid h-20 w-20 place-items-center rounded-full bg-white text-4xl shadow-sm" aria-hidden>
          <AvatarImage photo={photo} avatar={avatar.id} size={80} />
          <span className="absolute -right-1 -bottom-1 text-2xl">{flagEmoji(countryForLanguage(locale))}</span>
        </span>
        <div className="min-w-0">
          {editingName ? (
            <form
              className="flex items-center gap-1.5"
              onSubmit={(event) => {
                event.preventDefault();
                saveName();
              }}
            >
              <input
                ref={nameInput}
                className="h-10 w-full min-w-0 max-w-[11rem] rounded-xl border border-line bg-white px-2.5 text-xl font-extrabold"
                value={draftName}
                maxLength={24}
                aria-label={text("Tên hiển thị")}
                data-no-translate
                onChange={(event) => setDraftName(event.target.value)}
                onBlur={() => {
                  if (skipBlur.current) {
                    skipBlur.current = false;
                    return;
                  }
                  saveName();
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    skipBlur.current = true;
                    setDraftName(progress.name);
                    setEditingName(false);
                  }
                }}
              />
              <button
                type="submit"
                aria-label={text("Lưu")}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cinnabar text-white"
                onMouseDown={(event) => event.preventDefault()}
              >
                <Check className="h-4 w-4" aria-hidden />
              </button>
            </form>
          ) : (
            <button type="button" className="flex max-w-full items-center gap-1.5 text-left" onClick={startEditName} aria-label={text("Sửa tên")}>
              <span className="truncate text-[2rem] font-extrabold leading-tight" data-no-translate>{progress.name}</span>
              <Pencil className="h-4 w-4 shrink-0 text-soft" aria-hidden />
            </button>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <StudyRankPill level={studyLevel} compact />
          </div>
          <p className="mt-1 whitespace-nowrap text-[13px] text-soft">{text("{minutes} phút hôm nay · {total} phút đã học · {words} từ", { minutes, total: totalMinutes, words: learned })}</p>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#f3e0d0]">
        <div className="h-full bg-gold" style={{ width: `${rank.ratio * 100}%` }} />
      </div>
      <p className="mt-1 text-xs font-bold text-soft">{rank.next ? text("{left} xu nữa tới {name}", { left: rank.next.min - progress.xuEarned, name: text(rank.next.name) }) : text("Hạng cao nhất")} · {text("chuỗi {streak} ngày · {days} ngày · {level}", { streak: progress.streak, days: progress.activeDates.length, level: text(level.name) })}</p>
      <div className="mt-3">
        <AvatarPicker avatar={avatar.id} onPickSystem={(id) => setAvatar(id)} stacked />
      </div>

      <AccountBackupCard />

      {XU_UNLOCK ? (
        <section className="mt-4 rounded-3xl bg-white p-4 shadow-sm" data-package-card>
          <h2 className="text-lg font-extrabold">{text("Gói học")}</h2>
          <p className="mt-1 text-sm leading-6 text-soft">{text("Bạn có {n} xu. Học miễn phí và đổi xu đến hết L1-7 (Sinh nhật). Từ L1-8 trở đi cần gói học còn hạn và vẫn mở từng bài bằng xu theo đúng bậc (không nhảy cóc). Khi hết hạn gói, bài từ L1-8 sẽ khóa lại và giữ nguyên tiến độ.", { n: Math.floor(progress.xu) })}</p>
          <p className="mt-2 text-sm leading-6 text-soft">{premium ? (entitlement.expiresAt ? text("Gói học còn hạn đến {date}.", { date: new Date(entitlement.expiresAt).toLocaleDateString() }) : text("Gói học trọn đời, không hết hạn.")) : text("Đổi xu miễn phí đến hết L1-7. Từ L1-8 đến Cấp 7 cần gói học còn hạn và mở từng bài bằng xu theo bậc.")}</p>
          <div className="mt-3 flex justify-center">
            <Link href="/mua-goi/" className="inline-flex h-12 min-w-[60%] items-center justify-center rounded-full bg-cinnabar px-8 text-base font-extrabold text-white shadow-sm">
              {premium ? text("Xem gói") : text("Mua gói học")}
            </Link>
          </div>
        </section>
      ) : (
      <section className="mt-4 rounded-3xl bg-white p-4 shadow-sm" data-package-card>
        <h2 className="text-lg font-extrabold">{premium ? text("Gói học đầy đủ") : text("Gói học")}</h2>
        <p className="mt-1 text-sm leading-6 text-soft">
          {premium ? text("Đã mở khóa. Bản này lưu trên máy, nguồn {source}.", { source: entitlement.source === "mock" ? text("giả lập") : entitlement.source }) : text("Bạn đang học các bài miễn phí.")}
        </p>
        <div className="mt-3 flex justify-center">
          <Link href="/mua-goi/" className="inline-flex h-12 min-w-[60%] items-center justify-center rounded-full bg-cinnabar px-8 text-base font-extrabold text-white shadow-sm">
            {premium ? text("Xem gói") : text("Mua gói học")}
          </Link>
        </div>
        {premium && entitlement.source === "mock" ? (
          <button type="button" className="mt-3 block w-full text-center text-sm font-bold text-soft" onClick={() => void revokeMock()}>
            {text("Đóng gói thử trên máy này")}
          </button>
        ) : null}
      </section>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Stat label={text("Từ thuộc")} value={String(known)} />
        <Stat label={text("Chữ đã viết")} value={String(chars)} />
        <Stat label={text("Lần nói")} value={String(speaks)} />
      </div>
      <div className="mt-3 rounded-3xl bg-white p-4 shadow-sm">
        <p className="text-sm font-extrabold">{text("7 ngày gần đây")}</p>
        <div className="mt-3 grid grid-cols-7 gap-1">
          {days.map((day) => (
            <div key={day.key} className="text-center">
              <span className={`mx-auto grid h-8 w-8 place-items-center rounded-full text-xs font-extrabold ${day.active ? "bg-cinnabar text-white" : "bg-[#fbf6ee] text-soft"}`}>
                {day.label}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-soft">{progress.streak ? text("Chuỗi hiện tại: {streak} ngày", { streak: progress.streak }) : text("Học một bài để thắp lửa.")}</p>
      </div>

      <section className="mt-4 rounded-3xl bg-white p-4 shadow-sm" data-rank-card>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">{text("Hạng học tập & VIP")}</h2>
          <StudyRankPill level={studyLevel} compact />
        </div>
        <div className="mt-1 flex justify-end">
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-full px-1 py-1 text-sm font-bold text-soft"
            aria-expanded={rankOpen}
            aria-controls="rank-overview"
            onClick={() => setRankOpen((open) => !open)}
          >
            <span>{text("VIP {n} · Xem 7 cấp", { n: diamonds.vip ?? 0 })}</span>
            <span aria-hidden className={`inline-block transition-transform ${rankOpen ? "rotate-180" : ""}`}>▾</span>
          </button>
        </div>
        {rankOpen ? (
          <div id="rank-overview">
            <p className="mt-1 text-xs leading-5 text-soft">
              {diamonds.vipStatus.next
                ? text("VIP tăng theo tổng kim cương đã mua ({spent}đ / {next}đ để lên {label}).", {
                    spent: diamonds.spendVnd.toLocaleString("vi-VN"),
                    next: diamonds.vipStatus.next.minVnd.toLocaleString("vi-VN"),
                    label: diamonds.vipStatus.next.label,
                  })
                : text("Bạn đã đạt cấp VIP cao nhất (VIP 7).")}
            </p>
            <RankOverviewGrid currentLevel={studyLevel} />
          </div>
        ) : null}
        <div className="mt-2 divide-y divide-[#f1e6da] border-t border-[#f1e6da]">
          <label className="flex cursor-pointer items-center justify-between gap-3 py-3">
            <span className="text-base font-bold">{text("Ẩn cấp độ")}</span>
            <Switch
              label={text("Ẩn cấp độ")}
              checked={privacy.hideLevel}
              onChange={(next) => {
                privacy.setHideLevel(next);
                syncPrivacyToCloud(next, privacy.hideStudy);
              }}
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3 py-3">
            <span className="text-base font-bold">{text("Ẩn thời gian học")}</span>
            <Switch
              label={text("Ẩn thời gian học")}
              checked={privacy.hideStudy}
              onChange={(next) => {
                privacy.setHideStudy(next);
                syncPrivacyToCloud(privacy.hideLevel, next);
              }}
            />
          </label>
        </div>
      </section>

      <button type="button" className="mt-4 flex w-full items-center justify-between rounded-3xl bg-white px-4 py-3 shadow-sm" aria-pressed={progress.muted} onClick={() => setMuted(!progress.muted)}>
        <span className="text-lg font-extrabold">{text(progress.muted ? "Đang tắt âm thanh" : "Tắt âm thanh")}</span>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#fff1e4] text-cinnabar">{progress.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}</span>
      </button>

      {/* Kept from earlier versions so language, notebook, leaderboard, missions and reset stay reachable. */}
      <section className="card mt-4 p-4">
        <h2 className="font-extrabold">{text("Ngôn ngữ")}</h2>
        <LanguagePicker />
      </section>
      <Link href="/so-tay/" className="card mt-4 block px-4 py-3 font-extrabold">{text("Sổ tay")}</Link>
      <Link href="/xep-hang/" className="card mt-2 block px-4 py-3 font-extrabold">{text("Bảng xếp hạng")}</Link>
      <Link href="/nhiem-vu/" className="card mt-2 block px-4 py-3 font-extrabold">{text("Nhiệm vụ và xu")}</Link>
      <Button className="mt-4 w-full" variant="outline" onClick={() => setConfirm(true)}>{text("Xóa tiến độ học")}</Button>

      <p className="mt-5 text-center text-xs leading-5 text-soft">
        <Link href="/privacy/" className="underline-offset-2 hover:underline">{text("Chính sách quyền riêng tư")}</Link>
        <span aria-hidden> · </span>
        <Link href="/tro-chuyen/dieu-khoan/" className="underline-offset-2 hover:underline">{text("Điều khoản sử dụng")}</Link>
      </p>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogTitle>{text("Xóa tiến độ?")}</DialogTitle>
          <DialogDescription>{text("XP, chuỗi ngày và chữ đã thuộc sẽ mất. Gói học trên máy này vẫn giữ.")}</DialogDescription>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setConfirm(false)}>{text("Giữ lại")}</Button>
            <Button onClick={() => { resetProgress(); setConfirm(false); }}>{text("Xóa")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <span className="relative inline-flex h-7 w-12 shrink-0 items-center">
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
      />
      <span aria-hidden className={`h-7 w-12 rounded-full transition-colors ${checked ? "bg-cinnabar" : "bg-[#d9d4cc]"}`} />
      <span aria-hidden className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white px-2 py-3 text-center shadow-sm">
      <p className="text-3xl font-extrabold">{value}</p>
      <p className="text-xs font-bold text-soft">{label}</p>
    </div>
  );
}
