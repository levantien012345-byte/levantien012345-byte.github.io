"use client";

import { ScreenHeader } from "@/components/providers";
import { useText } from "@/i18n/locale";
import { useStars } from "@/lib/memory";

export default function Page() {
  const text = useText();
  const stars = useStars();
  return (
    <div>
      <ScreenHeader title={text("Sổ tay")} back="/toi/" />
      {stars.length === 0 ? <p className="px-4 pt-6 text-sm text-soft">{text("Chưa lưu từ nào.")}</p> : (
        <ul className="space-y-2 px-4">
          {stars.map((card) => (
            <li key={card.id} className="card flex items-center gap-3 px-3 py-3">
              <span lang="zh-Hans" translate="no" data-no-translate className="hanzi text-2xl">{card.hanzi}</span>
              <span>
                <span translate="no" data-no-translate lang="zh-Latn-pinyin" className="pinyin block text-sm font-bold text-jade">{card.pinyin}</span>
                <span className="text-sm text-soft">{text({ vi: card.vi, th: card.th })}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
