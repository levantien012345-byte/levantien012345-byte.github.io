"use client";

import { useState } from "react";
import { ScreenHeader } from "@/components/providers";
import { useText } from "@/i18n/locale";
import { Button } from "@/components/ui/button";

const CARDS = [
  { hanzi: "周末", vi: "cuối tuần", th: "วันหยุดสุดสัปดาห์", options: ["周末", "机场", "医院", "银行"] },
  { hanzi: "电影", vi: "phim", th: "หนัง", options: ["菜单", "电影", "护照", "工资"] },
  { hanzi: "聊天", vi: "trò chuyện", th: "คุย", options: ["聊天", "跑步", "下雨", "车票"] },
];

export default function Page() {
  const text = useText();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const card = CARDS[index % CARDS.length];
  const meaning = text({ vi: card.vi, th: card.th });
  return (
    <div>
      <ScreenHeader title={text("Đoán từ")} back="/tro-chuyen/" />
      <div className="px-4">
        <p className="text-sm text-soft">{text("Chọn chữ Hán đúng với nghĩa.")}</p>
        <p className="mt-4 text-center text-3xl font-extrabold">{meaning}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {card.options.map((option) => {
            const right = picked && option === card.hanzi;
            const wrong = picked === option && option !== card.hanzi;
            return (
              <button key={option} type="button" className={`hanzi h-16 rounded-2xl text-2xl font-bold ${right ? "bg-jade text-white" : wrong ? "bg-cinnabar text-white" : "bg-white"}`} onClick={() => setPicked(option)}>
                {option}
              </button>
            );
          })}
        </div>
        {picked ? <p className="mt-3 text-center text-sm font-bold">{picked === card.hanzi ? text("Đáp án đúng") : text("Đáp án: {answer}", { answer: card.hanzi })}</p> : null}
        <Button className="mt-4 w-full" variant="outline" onClick={() => { setIndex((value) => value + 1); setPicked(null); }}>{text("Câu tiếp")}</Button>
      </div>
    </div>
  );
}
