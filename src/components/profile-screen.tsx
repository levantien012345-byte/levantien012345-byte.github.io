"use client";

import { AvatarImage, AvatarPicker } from "./avatar-picker";
import { useCustomAvatar } from "@/lib/avatar-photo";
import { systemAvatar } from "@/lib/system-avatars";

import { XU_UNLOCK } from "@/lib/unlock";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { rankFor } from "@/lib/economy";
import { recentDays, studyMinutesToday, studyMinutesTotal, wordsLearned } from "@/lib/learn";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { useLearning } from "./providers";
import { useLocale, useText } from "@/i18n/locale";
import { LanguagePicker } from "./language-picker";
import { ReminderCorner } from "./reminder-corner";
import { countryForLanguage, flagEmoji } from "@/lib/countries";
import { usePromoClock } from "./promo-banner";
import { Button } from "./ui/button";
import { useStorePrices } from "@/lib/use-store-prices";
import { useDiamonds } from "@/lib/diamonds";
import { useProfilePrivacy } from "@/lib/profile-privacy";
import { studyLevelOf } from "@/lib/rank";
import { RankOverviewGrid, StudyRankPill, VipPill } from "./rank-badges";
import { LIVE_ROOMS_READY } from "@/lib/live/config";
import { socialService } from "@/lib/live/client";
import { faceFor } from "@/lib/live/logic";
import { roomAvatar } from "@/lib/avatar-photo";

export function ProfileScreen() {
  const text = useText();
  const price = useStorePrices();
  const locale = useLocale();
  const promo = usePromoClock();
  const { progress, level, premium, today, setName, setMuted, setAvatar, resetProgress, revokeMock, entitlement } = useLearning();
  const [confirm, setConfirm] = useState(false);
  const standalone = useSyncExternalStore(subscribeStandalone, readStandalone, () => false);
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
    <div className="relative px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <ReminderCorner />
      <div className="flex items-center gap-3 pr-24">
        <span className="relative grid h-20 w-20 place-items-center rounded-full bg-white text-4xl shadow-sm" aria-hidden>
          <AvatarImage photo={photo} avatar={avatar.id} size={80} />
          <span className="absolute -right-1 -bottom-1 text-2xl">{flagEmoji(countryForLanguage(locale))}</span>
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-sm font-bold text-soft" data-no-translate>{progress.name}</p>
            <StudyRankPill level={studyLevel} compact />
            <VipPill vip={diamonds.vip} compact />
          </div>
          <h1 className="text-2xl font-extrabold">{text(rank.name)} · {text("{n} xu", { n: progress.xu })}</h1>
          <p className="text-sm text-soft">{text("{minutes} phút hôm nay · {total} phút đã học · {words} từ", { minutes, total: totalMinutes, words: learned })}</p>
        </div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#f3e0d0]">
        <div className="h-full bg-gold" style={{ width: `${rank.ratio * 100}%` }} />
      </div>
      <p className="mt-1 text-xs font-bold text-soft">{rank.next ? text("{left} xu nữa tới {name}", { left: rank.next.min - progress.xuEarned, name: text(rank.next.name) }) : text("Hạng cao nhất")} · {text("chuỗi {streak} ngày · {days} ngày · {level}", { streak: progress.streak, days: progress.activeDates.length, level: text(level.name) })}</p>
      <div className="mt-3">
        <AvatarPicker avatar={avatar.id} onPickSystem={(id) => setAvatar(id)} />
      </div>
      {premium || XU_UNLOCK ? null : (
        <Link href="/mua-goi/" className="mt-4 block rounded-3xl p-4 text-white" style={{ background: "#2a1b14" }}>
          <p className="text-xs font-bold text-gold">{text("Gói đang mở")}</p>
          <p className="font-extrabold">{promo.active ? <><span className="mr-2 text-xs line-through opacity-70">{price("thang")}</span>{price("thang-sale")} · <span className="mr-2 text-xs line-through opacity-70">{price("nam")}</span>{price("nam-sale")} · <span className="mr-2 text-xs line-through opacity-70">{price("doi")}</span>{price("doi-sale")}</> : text("1 tháng {a} · 12 tháng {b} · trọn đời {c}", { a: price("thang"), b: price("nam"), c: price("doi") })}</p>
          {promo.active ? <p className="mt-1 text-xs font-bold text-gold">{text("Giảm 10% cho người mới")} · {text("Còn {time}", { time: promo.left })}</p> : null}
        </Link>
      )}
      <label className="mt-4 block text-sm font-extrabold">
        {text("Tên hiển thị")}
        <input
          className="mt-1 h-12 w-full rounded-2xl border border-line bg-white px-3 font-bold"
          value={progress.name}
          maxLength={24}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <section className="card mt-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-extrabold">{text("Hạng học tập & VIP")}</h2>
          <div className="flex items-center gap-1.5">
            <StudyRankPill level={studyLevel} compact />
            <VipPill vip={diamonds.vip} compact />
          </div>
        </div>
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
      </section>

      <section className="card mt-4 p-4">
        <h2 className="font-extrabold">{text("Cài đặt hiển thị hồ sơ")}</h2>
        <p className="mt-1 text-xs leading-5 text-soft">{text("Tự chọn ẩn hoặc hiện thông tin khi người khác xem hồ sơ của bạn trong phòng nói chuyện.")}</p>
        <div className="mt-3 space-y-2.5">
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[#fff8f3] px-3.5 py-2.5">
            <span className="text-sm font-bold">{text("Ẩn cấp độ")}</span>
            <input
              type="checkbox"
              role="switch"
              aria-label={text("Ẩn cấp độ")}
              checked={privacy.hideLevel}
              onChange={(event) => {
                const next = event.target.checked;
                privacy.setHideLevel(next);
                syncPrivacyToCloud(next, privacy.hideStudy);
              }}
              className="h-5 w-5 accent-[#c83e2b]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[#fff8f3] px-3.5 py-2.5">
            <span className="text-sm font-bold">{text("Ẩn thời gian học")}</span>
            <input
              type="checkbox"
              role="switch"
              aria-label={text("Ẩn thời gian học")}
              checked={privacy.hideStudy}
              onChange={(event) => {
                const next = event.target.checked;
                privacy.setHideStudy(next);
                syncPrivacyToCloud(privacy.hideLevel, next);
              }}
              className="h-5 w-5 accent-[#c83e2b]"
            />
          </label>
        </div>
      </section>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Stat label={text("Từ thuộc")} value={String(known)} />
        <Stat label={text("Chữ đã viết")} value={String(chars)} />
        <Stat label={text("Lần nói")} value={String(speaks)} />
      </div>
      <div className="card mt-4 p-4">
        <p className="text-sm font-extrabold">{text("7 ngày gần đây")}</p>
        <div className="mt-3 grid grid-cols-7 gap-1">
          {days.map((day) => (
            <div key={day.key} className="text-center">
              <span className={`mx-auto grid h-8 w-8 place-items-center rounded-full text-xs font-extrabold ${day.active ? "bg-cinnabar text-white" : "bg-white text-soft"}`}>
                {day.label}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-soft">{progress.streak ? text("Chuỗi hiện tại: {streak} ngày", { streak: progress.streak }) : text("Học một bài để thắp lửa.")}</p>
      </div>

      <section className="card mt-4 p-4">
        <h2 className="font-extrabold">{text("Thêm vào Màn hình chính")}</h2>
        {standalone ? (
          <p className="mt-1 text-sm leading-6 text-soft">{text("Bạn đang học trong ứng dụng. Tốt lắm.")}</p>
        ) : (
          <ol className="mt-2 space-y-2 text-sm leading-6">
            <li><b>1.</b> {text("Mở trang này bằng Safari trên iPhone.")}</li>
            <li><b>2.</b> {text("Nhấn nút Chia sẻ (hình vuông có mũi tên).")}</li>
            <li><b>3.</b> {text("Chọn Thêm vào Màn hình chính.")}</li>
            <li><b>4.</b> {text("Nhấn Thêm. Icon Chinese SayHi sẽ nằm cùng các app.")}</li>
          </ol>
        )}
        <p className="mt-2 text-sm leading-6 text-soft">{text("Nếu máy không đọc được tiếng Trung, vào Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói, rồi tải giọng Trung Quốc.")}</p>
      </section>

      {XU_UNLOCK ? (
        <section className="card mt-4 p-4">
          <h2 className="font-extrabold">{text("Mở bài bằng xu")}</h2>
          <p className="mt-1 text-sm leading-6 text-soft">{text("Bạn có {n} xu. Học xong phần Từ vựng của mỗi bài sẽ đổi điểm sang xu, mỗi bài 1 lần (bài 1–9: 5 điểm = 1 xu; bài 10–19: 10 điểm = 1 xu). Qua bài rồi đổi xu để mở bài tiếp theo theo thứ tự (bài 3–9: 8 xu; bài 10–19: 20 xu; từ bài 20 cần gói học). Xu học tập còn dư sẽ mất khi mở bài mới; xu từ hoa và quảng cáo được giữ lại.", { n: Math.floor(progress.xu) })}</p>
          <p className="mt-2 text-sm leading-6 text-soft">{premium ? (entitlement.expiresAt ? text("Gói học còn hạn đến {date}.", { date: new Date(entitlement.expiresAt).toLocaleDateString() }) : text("Gói học trọn đời, không hết hạn.")) : text("{n} bài đầu học bằng xu. Từ bài {next} trở đi, mua một gói học để mở toàn bộ bài học và từ vựng.", { n: 15, next: 16 })}</p>
          <Button asChild className="mt-3" variant={premium ? "outline" : "default"}>
            <Link href="/mua-goi/">{premium ? text("Xem gói") : text("Mua gói học")}</Link>
          </Button>
        </section>
      ) : (
      <section className="card mt-4 p-4">
        <h2 className="font-extrabold">{premium ? text("Gói học đầy đủ") : text("Gói học")}</h2>
        <p className="mt-1 text-sm leading-6 text-soft">
          {premium ? text("Đã mở khóa. Bản này lưu trên máy, nguồn {source}.", { source: entitlement.source === "mock" ? text("giả lập") : entitlement.source }) : text("Bạn đang học các bài miễn phí.")}
        </p>
        <Button asChild className="mt-3" variant={premium ? "outline" : "default"}>
          <Link href="/mua-goi/">{premium ? text("Xem gói") : text("Mua gói học")}</Link>
        </Button>
        {premium && entitlement.source === "mock" ? (
          <button type="button" className="mt-3 block text-sm font-bold text-soft" onClick={() => void revokeMock()}>
            {text("Đóng gói thử trên máy này")}
          </button>
        ) : null}
      </section>
      )}

      <button type="button" className="mt-4 flex w-full items-center justify-between rounded-3xl bg-white px-4 py-3" aria-pressed={progress.muted} onClick={() => setMuted(!progress.muted)}>
        <span className="font-extrabold">{text(progress.muted ? "Đang tắt âm thanh" : "Tắt âm thanh")}</span>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#fff1e4]">{progress.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}</span>
      </button>
      <section className="card mt-4 p-4">
        <h2 className="font-extrabold">{text("Ngôn ngữ")}</h2>
        <LanguagePicker />
      </section>
      <Link href="/so-tay/" className="card mt-4 block px-4 py-3 font-extrabold">{text("Sổ tay")}</Link>
      <Link href="/xep-hang/" className="card mt-2 block px-4 py-3 font-extrabold">{text("Bảng xếp hạng")}</Link>
      <Link href="/nhiem-vu/" className="card mt-2 block px-4 py-3 font-extrabold">{text("Nhiệm vụ và xu")}</Link>
      <Button className="mt-4 w-full" variant="outline" onClick={() => setConfirm(true)}>{text("Xóa tiến độ học")}</Button>
      <section className="card mt-4 p-4">
        <h2 className="font-extrabold">{text("Nguồn và giấy phép")}</h2>
        <p className="mt-1 text-sm leading-6 text-soft">{text("Hình trên thẻ từ là Twemoji, do Twitter và những người đóng góp vẽ, giấy phép CC-BY 4.0. Hán tự và phiên âm đối chiếu danh sách complete-hsk-vocabulary (MIT). Nghĩa tiếng Việt, nghĩa tiếng Thái, câu đọc, bài khóa và quiz là nội dung riêng của Chinese SayHi.")}</p>
      </section>
      <p className="mt-4 text-center text-xs leading-5 text-soft">{text("Chinese SayHi viết nội dung riêng cho người mới học tiếng Trung. Không chép sách giáo khoa.")}</p>
      <p className="mt-2 text-center text-xs leading-5 text-soft">© 2026 Lê Văn Tiên · <Link href="/privacy/" className="font-extrabold text-cinnabar underline">{text("Chính sách quyền riêng tư")}</Link></p>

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


function subscribeStandalone() {
  return () => undefined;
}

function readStandalone() {
  const ios = "standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return ios || window.matchMedia("(display-mode: standalone)").matches;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card px-2 py-3 text-center">
      <p className="text-2xl font-extrabold">{value}</p>
      <p className="text-[11px] font-bold text-soft">{label}</p>
    </div>
  );
}
