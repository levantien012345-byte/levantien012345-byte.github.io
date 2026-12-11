"use client";

import Link from "next/link";
import { useState } from "react";
import { courseNodes, visualState } from "@/lib/course";
import { AD_XU, DAILY_AD_LIMIT, MOCK_ADS_ENABLED, DAILY_SHARE_LIMIT, SHARE_REWARDS_ENABLED, SHARE_XU } from "@/lib/economy";
import { DAILY_GOAL_MINUTES, studyMinutesToday } from "@/lib/learn";
import { ScreenHeader, useLearning } from "@/components/providers";
import { useText } from "@/i18n/locale";
import { RewardedAdButton } from "@/components/live/rewarded-ad";

export default function Page() {
  const text = useText();
  const { progress, premium, today, watchAd, shareReward } = useLearning();
  const [note, setNote] = useState("");
  const nodes = courseNodes();
  const current = nodes.find((node) => visualState(node, nodes, progress, premium) === "current" || visualState(node, nodes, progress, premium) === "premium");
  const minutes = studyMinutesToday(progress, today);
  const spoke = Object.entries(progress.grants).some(([key, value]) => key.startsWith("speak:") && value === today);
  const reviewed = progress.grants["quiz:on-tap"] === today;
  const tasks = [
    { title: text("Học bài trên bản đồ"), done: current ? Boolean(progress.lessons[current.topic.slug]) : true, href: current ? `/bai/?id=${current.topic.slug}` : "/" },
    { title: text("Ôn tập một lượt"), done: reviewed, href: "/on-tap/" },
    { title: text("Luyện nói một câu"), done: spoke, href: "/noi/" },
    { title: text("Học đủ 10 phút ({done}/10)", { done: Math.min(minutes, 10) }), done: minutes >= 10, href: "/" },
  ];
  return (
    <div>
      <ScreenHeader title="Nhiệm vụ" back="/" />
      <ul className="space-y-2 px-4">
        {tasks.map((task) => (
          <li key={task.title}>
            <Link href={task.href} className="card flex items-center justify-between px-4 py-3">
              <span className="font-extrabold">{task.title}</span>
              <span className={`text-sm font-extrabold ${task.done ? "text-jade" : "text-soft"}`}>{task.done ? text("Xong") : text("Làm")}</span>
            </Link>
          </li>
        ))}
      </ul>
      {MOCK_ADS_ENABLED ? (
        <p className="px-4 pt-3 text-sm text-soft">{text("Mục tiêu hôm nay là {goal} phút. Quảng cáo mẫu, tối đa {ads} lần một ngày, mỗi lần {xu} xu.", { goal: DAILY_GOAL_MINUTES, ads: DAILY_AD_LIMIT, xu: AD_XU })}</p>
      ) : null}
      <div className="mt-3 grid gap-2 px-4">
        <RewardedAdButton />
        {MOCK_ADS_ENABLED ? (
          <button type="button" className="h-12 rounded-full bg-cinnabar font-extrabold text-white" onClick={() => setNote(watchAd())}>
            {text("Xem quảng cáo mẫu (+{xu} xu)", { xu: AD_XU })}
          </button>
        ) : null}
        {SHARE_REWARDS_ENABLED ? (
          <button type="button" className="h-12 rounded-full bg-white font-extrabold" onClick={() => setNote(shareReward())}>
            {text("Chia sẻ mẫu (+{xu} xu, tối đa {limit}/ngày)", { xu: SHARE_XU, limit: DAILY_SHARE_LIMIT })}
          </button>
        ) : null}
        {note ? <p className="text-sm font-bold text-jade">{text(note)}</p> : null}
      </div>
    </div>
  );
}
