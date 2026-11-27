"use client";

import { useState } from "react";
import { ScreenHeader } from "@/components/providers";
import { useText } from "@/i18n/locale";

const POSTS = [
  { name: "Lan", flag: "🇻🇳", hanzi: "今天的咖啡有点苦，但是我还是喝完了。", vi: "Cà phê hôm nay hơi đắng, nhưng tôi vẫn uống hết.", th: "กาแฟวันนี้ขมไปหน่อย แต่ฉันก็ดื่มจนหมด", likes: 12 },
  { name: "Mai", flag: "🇹🇭", hanzi: "下班以后想去公园走走。", vi: "Tan làm muốn ra công viên đi dạo.", th: "เลิกงานแล้วอยากไปเดินสวน", likes: 8 },
  { name: "Chen", flag: "🇨🇳", hanzi: "学中文的第一句，我想说谢谢。", vi: "Câu tiếng Trung đầu tiên tôi muốn nói là cảm ơn.", th: "ประโยคภาษาจีนแรกที่อยากพูดคือขอบคุณ", likes: 21 },
];

export default function Page() {
  const text = useText();
  const [likes, setLikes] = useState(POSTS.map((post) => post.likes));
  return (
    <div>
      <ScreenHeader title={text("Khoảnh khắc")} back="/tro-chuyen/" />
      <ul className="space-y-3 px-4">
        {POSTS.map((post, index) => (
          <li key={post.hanzi} className="card p-4">
            <p className="text-sm font-extrabold">{post.flag} {post.name}</p>
            <p className="hanzi mt-2 text-lg leading-8">{post.hanzi}</p>
            <p className="mt-1 text-sm text-soft">{text({ vi: post.vi, th: post.th })}</p>
            <button type="button" className="mt-2 text-sm font-extrabold text-cinnabar" onClick={() => setLikes((current) => current.map((value, at) => at === index ? value + 1 : value))}>
              {text("Thích")} · {likes[index]}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
