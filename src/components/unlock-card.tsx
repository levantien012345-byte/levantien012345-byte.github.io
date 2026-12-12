"use client";

import Link from "next/link";
import { useState } from "react";
import { lessonMeta } from "@/lib/course";
import { getTopic } from "@/lib/content";
import { useQueryParam } from "@/lib/query";
import { XU_UNLOCK } from "@/lib/unlock";
import { courseTopicOpen, isNextLevel, isNextTopic, lastLevel, levelAccess, levelCost, topicAccess, workAccess } from "@/lib/unlock-xu";
import { Mascot } from "./mascot";
import { PassOffer } from "./pass-offer";
import { ScreenHeader, useLearning } from "./providers";
import { useText } from "@/i18n/locale";
import { Button } from "./ui/button";

function titleOf(slug: string, text: (value: string) => string) {
  const meta = lessonMeta(slug);
  if (meta) return `${text(meta.code)} ${text(meta.title)}`;
  return text(getTopic(slug)?.title ?? slug);
}

function linkTo(slug: string) {
  return lessonMeta(slug) ? `/bai/?id=${slug}` : getTopic(slug)?.group === "work" ? "/di-lam/" : "/chu-de/";
}

/** Shows what a locked topic or level needs, and lets the learner spend xu to open it. */
export function UnlockCard({ topic, level }: { topic?: string; level?: number }) {
  const text = useText();
  const { progress, unlockTopic, unlockLevel } = useLearning();
  const [message, setMessage] = useState("");
  const label = (slug: string) => titleOf(slug, text);

  let heading = "";
  let state: "open" | "need-previous" | "need-xu" | "missing" | "ahead" = "open";
  let cost = 0;
  let previous: string | null = null;
  let previousLabel = "";
  let onSpend: () => string = () => "";
  let nextHref = "/";

  if (topic) {
    const work = workAccess(progress, topic);
    const access = work ?? topicAccess(progress, topic);
    heading = label(topic);
    nextHref = linkTo(topic);
    onSpend = () => unlockTopic(topic);
    if (access.state === "need-pass") return <PassOffer topicTitle={heading} />;
    if (access.state === "open") state = "open";
    else if (access.state === "need-level") {
      return <UnlockCard level={access.level} />;
    } else if (access.state === "need-previous") {
      // Only the single next topic shows a price. Topics further ahead just say to finish the one before.
      state = isNextTopic(progress, topic) ? "need-previous" : "ahead";
      cost = access.cost;
      previous = access.previous;
    } else {
      state = "need-xu";
      cost = access.cost;
      previous = access.previous;
    }
    if (previous) previousLabel = label(previous);
  } else {
    const target = Math.min(Math.max(level ?? 2, 2), lastLevel());
    const access = levelAccess(progress, target);
    heading = text("Cấp {n}", { n: target });
    cost = levelCost(target);
    nextHref = "/";
    onSpend = () => unlockLevel(target);
    if (access.state === "need-pass") return <PassOffer topicTitle={heading} />;
    if (access.state === "open") state = "open";
    else if (access.state === "need-previous-level") state = isNextLevel(progress, target) ? "missing" : "ahead";
    else state = "need-xu";
  }

  const enough = progress.xu >= cost;
  return (
    <div className="px-4 pt-2">
      <div className="card p-5">
        <Mascot mood={state === "open" ? "cheer" : "think"} className="h-20 w-20" />
        <h2 className="mt-2 text-2xl font-extrabold">{heading}</h2>
        {state === "open" ? (
          <p className="mt-1 text-sm leading-6 text-soft">{text("Đã mở. Vào học thôi.")}</p>
        ) : null}
        {state === "need-previous" && previous ? (
          <p className="mt-1 text-sm leading-6 text-soft">
            {lessonMeta(previous) ? text("Học xong phần Từ vựng của bài «{prev}» để qua bài và đổi điểm sang xu. Sau đó đổi {cost} xu để mở bài này.", { prev: previousLabel, cost }) : text("Đọc đúng hết các câu trong phần Luyện nói của bài «{prev}» để qua bài. Sau đó đổi {cost} xu để mở bài này.", { prev: previousLabel, cost })}
          </p>
        ) : null}
        {state === "ahead" ? (
          <p className="mt-1 text-sm leading-6 text-soft" data-ahead>{text("Học xong bài trước để mở")}</p>
        ) : null}
        {state === "missing" ? (
          <p className="mt-1 text-sm leading-6 text-soft">
            {text("Qua hết các bài của cấp {prev} trước. Sau đó đổi {cost} xu để mở cấp này.", { prev: Math.max(1, (level ?? 2) - 1), cost })}
          </p>
        ) : null}
        {state === "need-xu" ? (
          <>
            <p className="mt-1 text-sm leading-6 text-soft">
              {topic
                ? text("Bạn đã qua bài trước. Đổi {cost} xu để mở bài này.", { cost })
                : text("Bạn đã qua hết cấp trước. Đổi {cost} xu để mở cấp này.", { cost })}
            </p>
          </>
        ) : null}
        {state !== "open" && state !== "ahead" ? <p className="mt-3 text-3xl font-extrabold">{Math.floor(progress.xu)}/{text("{n} xu", { n: cost })}</p> : null}
        {state === "need-xu" && !enough ? (
          <p className="mt-1 text-sm leading-6 text-soft">{text("Còn thiếu {n} xu. Học Từ vựng để đổi điểm sang xu (mỗi bài 1 lần), nhận hoặc mua hoa, hay xem quảng cáo để có thêm xu.", { n: Math.ceil(cost - progress.xu) })}</p>
        ) : null}
        {state === "need-xu" ? (
          <Button className="mt-4 w-full" variant="jade" disabled={!enough} onClick={() => setMessage(onSpend())}>
            {text("Đổi {cost} xu để mở", { cost })}
          </Button>
        ) : null}
        {state !== "open" ? <p className="mt-2 text-xs leading-5 text-soft">{text("Xu học tập còn dư sẽ mất khi mở bài mới. Xu từ hoa và quảng cáo được giữ lại.")}</p> : null}
        {previous && state !== "open" && lessonMeta(previous) ? (
          <Button asChild className="mt-4 w-full" variant="jade"><Link href={`/doc/?id=${previous}`}>{text("Học Từ vựng bài trước để kiếm xu")}</Link></Button>
        ) : null}
        {previous && state !== "open" ? (
          <Button asChild className="mt-3 w-full" variant="outline"><Link href={linkTo(previous)}>{text("Về bài trước")}</Link></Button>
        ) : null}
        {state === "open" ? <Button asChild className="mt-4 w-full" variant="jade"><Link href={nextHref}>{text("Vào học")}</Link></Button> : null}
        {message ? <p className="mt-3 text-center text-sm font-bold text-jade">{text(message)}</p> : null}
        <Button asChild className="mt-3 w-full" variant="ghost"><Link href="/">{text("Vào bản đồ")}</Link></Button>
      </div>
    </div>
  );
}

/** In xu mode, a lesson screen reached by a direct link still needs the lesson to be open. */
export function QueryGate({ param, children }: { param: string; children: React.ReactNode }) {
  const slug = useQueryParam(param);
  const { progress } = useLearning();
  if (XU_UNLOCK && slug && lessonMeta(slug) && !courseTopicOpen(progress, slug)) {
    return (
      <div>
        <ScreenHeader title={lessonMeta(slug)?.title ?? ""} back="/" />
        <UnlockCard topic={slug} />
      </div>
    );
  }
  return <>{children}</>;
}
