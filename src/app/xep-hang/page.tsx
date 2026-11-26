"use client";

import { rankFor, RANKS } from "@/lib/economy";
import { ScreenHeader, useLearning } from "@/components/providers";

const SAMPLE = [
  { name: "Hà (mẫu)", xu: 860 },
  { name: "Minh (mẫu)", xu: 420 },
  { name: "An (mẫu)", xu: 190 },
  { name: "Chi (mẫu)", xu: 70 },
];

export default function Page() {
  const { progress } = useLearning();
  const mine = { name: `${progress.name} (bạn)`, xu: progress.xuEarned, you: true };
  const rows = [...SAMPLE.map((row) => ({ ...row, you: false })), mine].sort((a, b) => b.xu - a.xu);
  const rank = rankFor(progress.xuEarned);
  return (
    <div>
      <ScreenHeader title="Bảng xếp hạng" back="/toi/" />
      <div className="px-4 pb-8">
        <p className="text-sm leading-6 text-soft">Hạng tính theo xu đã nhận. Các tên “mẫu” chỉ để xem giao diện. Bảng thật cần cùng máy chủ tài khoản với phòng nói.</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {RANKS.map((item) => (
            <div key={item.id} className={`card px-2 py-2 text-center text-xs font-extrabold ${item.id === rank.id ? "ring-2 ring-cinnabar" : ""}`}>
              {item.name}
              <span className="mt-1 block text-[10px] text-soft">{item.min} xu</span>
            </div>
          ))}
        </div>
        <ol className="mt-4 space-y-2">
          {rows.map((row, index) => (
            <li key={row.name} className={`card flex items-center justify-between px-4 py-3 ${row.you ? "ring-2 ring-gold" : ""}`}>
              <span className="font-extrabold">{index + 1}. {row.name}</span>
              <span className="text-sm font-bold text-soft">{row.xu} xu · {rankFor(row.xu).name}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
