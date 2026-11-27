"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { rankFor } from "@/lib/economy";
import { recentDays, studyMinutesToday, studyMinutesTotal, wordsLearned } from "@/lib/learn";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { useLearning } from "./providers";
import { Button } from "./ui/button";

export function ProfileScreen() {
  const { progress, level, premium, today, setName, setMuted, setAvatar, resetProgress, revokeMock, entitlement } = useLearning();
  const [confirm, setConfirm] = useState(false);
  const standalone = useSyncExternalStore(subscribeStandalone, readStandalone, () => false);
  const days = recentDays(today, progress.activeDates);

  const rank = rankFor(progress.xuEarned);
  const learned = wordsLearned(progress);
  const minutes = studyMinutesToday(progress, today);
  const totalMinutes = studyMinutesTotal(progress);
  const avatar = AVATARS.find((item) => item.id === progress.avatar) ?? AVATARS[0];
  const known = Object.values(progress.words).filter((word) => word.known).length;
  const chars = Object.keys(progress.chars).length;
  const speaks = Object.keys(progress.speakingBest).length;

  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-white text-4xl shadow-sm" aria-hidden>{avatar.emoji}</span>
        <div>
          <p className="text-sm font-bold text-soft">{progress.name}</p>
          <h1 className="text-2xl font-extrabold">{rank.name} · {progress.xu} xu</h1>
          <p className="text-sm text-soft">{minutes} phút hôm nay · {totalMinutes} phút đã học · {learned} từ</p>
        </div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#f3e0d0]">
        <div className="h-full bg-gold" style={{ width: `${rank.ratio * 100}%` }} />
      </div>
      <p className="mt-1 text-xs font-bold text-soft">{rank.next ? `${rank.next.min - progress.xuEarned} xu nữa tới ${rank.next.name}` : "Hạng cao nhất"} · chuỗi {progress.streak} ngày · {progress.activeDates.length} ngày · {level.name}</p>
      <div className="mt-3 flex gap-2">
        {AVATARS.map((item) => (
          <button key={item.id} type="button" className={`grid h-12 w-12 place-items-center rounded-2xl bg-white text-2xl ${item.id === avatar.id ? "ring-2 ring-cinnabar" : ""}`} onClick={() => setAvatar(item.id)} aria-label={item.label}>
            {item.emoji}
          </button>
        ))}
      </div>
      {premium ? null : (
        <Link href="/mua-goi/" className="mt-4 block rounded-3xl p-4 text-white" style={{ background: "#2a1b14" }}>
          <p className="text-xs font-bold text-gold">Gói đang mở</p>
          <p className="font-extrabold">1 tháng 150.000đ · 12 tháng 500.000đ · trọn đời 2.000.000đ</p>
        </Link>
      )}
      <label className="mt-4 block text-sm font-extrabold">
        Tên hiển thị
        <input
          className="mt-1 h-12 w-full rounded-2xl border border-line bg-white px-3 font-bold"
          value={progress.name}
          maxLength={24}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <Stat label="Từ thuộc" value={String(known)} />
        <Stat label="Chữ đã viết" value={String(chars)} />
        <Stat label="Lần nói" value={String(speaks)} />
      </div>
      <div className="card mt-4 p-4">
        <p className="text-sm font-extrabold">7 ngày gần đây</p>
        <div className="mt-3 grid grid-cols-7 gap-1">
          {days.map((day) => (
            <div key={day.key} className="text-center">
              <span className={`mx-auto grid h-8 w-8 place-items-center rounded-full text-xs font-extrabold ${day.active ? "bg-cinnabar text-white" : "bg-white text-soft"}`}>
                {day.label}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-soft">{progress.streak ? `Chuỗi hiện tại: ${progress.streak} ngày` : "Học một bài để thắp lửa."}</p>
      </div>

      <section className="card mt-4 p-4">
        <h2 className="font-extrabold">Thêm vào Màn hình chính</h2>
        {standalone ? (
          <p className="mt-1 text-sm leading-6 text-soft">Bạn đang học trong ứng dụng. Tốt lắm.</p>
        ) : (
          <ol className="mt-2 space-y-2 text-sm leading-6">
            <li><b>1.</b> Mở trang này bằng Safari trên iPhone.</li>
            <li><b>2.</b> Nhấn nút Chia sẻ (hình vuông có mũi tên).</li>
            <li><b>3.</b> Chọn Thêm vào Màn hình chính.</li>
            <li><b>4.</b> Nhấn Thêm. Icon Tiểu Long sẽ nằm cùng các app.</li>
          </ol>
        )}
        <p className="mt-2 text-sm leading-6 text-soft">Nếu máy không đọc được tiếng Trung, vào Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói, rồi tải giọng Trung Quốc.</p>
      </section>

      <section className="card mt-4 p-4">
        <h2 className="font-extrabold">{premium ? "Gói học đầy đủ" : "Gói học"}</h2>
        <p className="mt-1 text-sm leading-6 text-soft">
          {premium ? `Đã mở khóa${entitlement.purchasedAt ? "" : ""}. Bản này lưu trên máy, nguồn ${entitlement.source === "mock" ? "giả lập" : entitlement.source}.` : "Bạn đang học các bài miễn phí."}
        </p>
        <Button asChild className="mt-3" variant={premium ? "outline" : "default"}>
          <Link href="/mua-goi/">{premium ? "Xem gói" : "Mua gói học"}</Link>
        </Button>
        {premium && entitlement.source === "mock" ? (
          <button type="button" className="mt-3 block text-sm font-bold text-soft" onClick={() => void revokeMock()}>
            Đóng gói thử trên máy này
          </button>
        ) : null}
      </section>

      <label className="mt-4 flex items-center justify-between rounded-3xl bg-white px-4 py-3">
        <span className="font-extrabold">Tắt âm thanh</span>
        <input type="checkbox" checked={progress.muted} onChange={(event) => setMuted(event.target.checked)} />
      </label>
      <Link href="/xep-hang/" className="card mt-4 block px-4 py-3 font-extrabold">Bảng xếp hạng</Link>
      <Link href="/nhiem-vu/" className="card mt-2 block px-4 py-3 font-extrabold">Nhiệm vụ và xu</Link>
      <Button className="mt-4 w-full" variant="outline" onClick={() => setConfirm(true)}>Xóa tiến độ học</Button>
      <section className="card mt-4 p-4">
        <h2 className="font-extrabold">Nguồn và giấy phép</h2>
        <p className="mt-1 text-sm leading-6 text-soft">Hình trên thẻ từ là Twemoji, do Twitter và những người đóng góp vẽ, giấy phép CC-BY 4.0. Hán tự và phiên âm đối chiếu danh sách complete-hsk-vocabulary (MIT). Nghĩa tiếng Việt, câu đọc, bài khóa và quiz là nội dung riêng của Tiểu Long.</p>
      </section>
      <p className="mt-4 text-center text-xs leading-5 text-soft">Tiểu Long viết nội dung riêng cho người Việt mới học tiếng Trung. Không chép sách giáo khoa.</p>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogTitle>Xóa tiến độ?</DialogTitle>
          <DialogDescription>XP, chuỗi ngày và chữ đã thuộc sẽ mất. Gói học trên máy này vẫn giữ.</DialogDescription>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setConfirm(false)}>Giữ lại</Button>
            <Button onClick={() => { resetProgress(); setConfirm(false); }}>Xóa</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const AVATARS = [
  { id: "long", label: "Rồng", emoji: "🐲" },
  { id: "lan", label: "Hoa", emoji: "🌸" },
  { id: "sen", label: "Sen", emoji: "🪷" },
  { id: "den", label: "Đèn", emoji: "🏮" },
];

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
