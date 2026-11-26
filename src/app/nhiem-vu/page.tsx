"use client";

import Link from "next/link";
import { courseNodes, visualState } from "@/lib/course";
import { DAILY_GOAL_MINUTES, studyMinutesToday } from "@/lib/learn";
import { ScreenHeader, useLearning } from "@/components/providers";

export default function Page() {
  const { progress, premium, today } = useLearning();
  const nodes = courseNodes();
  const current = nodes.find((node) => visualState(node, nodes, progress, premium) === "current" || visualState(node, nodes, progress, premium) === "premium");
  const minutes = studyMinutesToday(progress, today);
  const spoke = Object.entries(progress.grants).some(([key, value]) => key.startsWith("speak:") && value === today);
  const reviewed = progress.grants["quiz:on-tap"] === today;
  const tasks = [
    { title: "Học bài trên bản đồ", done: current ? Boolean(progress.lessons[current.topic.slug]) : true, href: current ? `/bai/?id=${current.topic.slug}` : "/" },
    { title: "Ôn tập một lượt", done: reviewed, href: "/on-tap/" },
    { title: "Luyện nói một câu", done: spoke, href: "/noi/" },
    { title: `Học đủ 10 phút (${Math.min(minutes, 10)}/10)`, done: minutes >= 10, href: "/" },
  ];
  return (
    <div>
      <ScreenHeader title="Nhiệm vụ" back="/" />
      <ul className="space-y-2 px-4">
        {tasks.map((task) => (
          <li key={task.title}>
            <Link href={task.href} className="card flex items-center justify-between px-4 py-3">
              <span className="font-extrabold">{task.title}</span>
              <span className={`text-sm font-extrabold ${task.done ? "text-jade" : "text-soft"}`}>{task.done ? "Xong" : "Làm"}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="px-4 pt-3 text-sm text-soft">Mục tiêu hôm nay là {DAILY_GOAL_MINUTES} phút. Làm nhiệm vụ cũng được tính giờ.</p>
    </div>
  );
}
