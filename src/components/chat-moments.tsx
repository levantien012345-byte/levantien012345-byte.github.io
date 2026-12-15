"use client";

import { useState } from "react";
import { useNameText, useText } from "@/i18n/locale";
import { MOMENT_POSTS, partnerById } from "@/lib/chat-script";
import { ScreenHeader } from "./providers";
import { ChatFace, NotRealBadge } from "./chat-face";

export function MomentsFeed() {
  const text = useText();
  const nameText = useNameText();
  const [likes, setLikes] = useState(MOMENT_POSTS.map((post) => post.likes));
  const [liked, setLiked] = useState(MOMENT_POSTS.map(() => false));
  return (
    <div>
      <ScreenHeader title={text("Khoảnh khắc")} back="/tro-chuyen/" />
      <p className="px-4 text-sm font-bold text-soft">{text("Bảng tin giả lập. Chưa có cộng đồng thật.")}</p>
      <ul className="mt-3 space-y-3 px-4">
        {MOMENT_POSTS.map((post, index) => {
          const partner = partnerById(post.partner);
          return (
            <li key={post.id} className="card p-4">
              <div className="flex items-center gap-2">
                <ChatFace face={partner.face} size={40} label={nameText(partner.name)} />
                <p className="font-extrabold">{nameText(partner.name)} <NotRealBadge /></p>
              </div>
              <p className="mt-2 text-xs font-bold text-jade">{post.pinyin}</p>
              <p className="hanzi mt-1 text-lg leading-8">{post.hanzi}</p>
              <p className="mt-1 text-sm text-soft">{text({ vi: post.vi, th: post.th })}</p>
              <button
                type="button"
                className="mt-2 text-sm font-extrabold text-cinnabar"
                aria-pressed={liked[index]}
                onClick={() => {
                  if (liked[index]) return;
                  setLiked((current) => current.map((value, at) => at === index ? true : value));
                  setLikes((current) => current.map((value, at) => at === index ? value + 1 : value));
                }}
              >
                {text("Thích")} · {likes[index]}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
