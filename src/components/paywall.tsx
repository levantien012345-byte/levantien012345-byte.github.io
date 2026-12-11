"use client";

import Link from "next/link";
import { PURCHASES_AVAILABLE } from "@/lib/purchase";
import { Mascot } from "./mascot";
import { PassOffer } from "./pass-offer";
import { useLearning } from "./providers";
import { UnlockCard } from "./unlock-card";
import { XU_UNLOCK } from "@/lib/unlock";
import { topicAccess } from "@/lib/unlock-xu";
import { useText } from "@/i18n/locale";
import { Button } from "./ui/button";

export function Paywall({ topicTitle, blurb, slug }: { topicTitle?: string; blurb?: string; slug?: string }) {
  const text = useText();
  const { progress } = useLearning();

  if (XU_UNLOCK) {
    if (slug && topicAccess(progress, slug).state !== "need-pass") return <UnlockCard topic={slug} />;
    if (!PURCHASES_AVAILABLE) {
      return (
        <div className="px-4 pt-2">
          <div className="card p-5">
            <Mascot mood="think" className="h-20 w-20" />
            <h2 className="mt-2 text-2xl font-extrabold">{text("Sắp có")}</h2>
            <p className="mt-1 text-sm leading-6 text-soft">{text("Phần này chưa mở trong bản này.")}</p>
            <Button asChild className="mt-4 w-full" variant="jade"><Link href="/">{text("Vào bản đồ")}</Link></Button>
          </div>
        </div>
      );
    }
    return <PassOffer topicTitle={topicTitle} />;
  }

  if (!PURCHASES_AVAILABLE) {
    return (
      <div className="px-4 pt-2">
        <div className="card p-5">
          <Mascot mood="think" className="h-20 w-20" />
          <h2 className="mt-2 text-2xl font-extrabold">{text("Sắp có")}</h2>
          <p className="mt-1 text-sm leading-6 text-soft">
            {topicTitle ? text("{title} chưa mở trong bản này.", { title: topicTitle }) : text("Phần này chưa mở trong bản này.")}{" "}
            {text("Bạn vẫn học tiếp các bài đã mở và đổi xu để mở cấp 2.")}
          </p>
          <Button asChild className="mt-4 w-full" variant="jade"><Link href="/">{text("Vào bản đồ")}</Link></Button>
        </div>
      </div>
    );
  }

  return <PassOffer topicTitle={topicTitle} blurb={blurb} />;
}

