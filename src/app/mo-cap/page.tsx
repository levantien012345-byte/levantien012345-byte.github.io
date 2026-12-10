"use client";

import Link from "next/link";
import { level2Cost, level3Cost, MOCK_ADS_ENABLED, SHARE_REWARDS_ENABLED } from "@/lib/economy";
import { PURCHASES_AVAILABLE } from "@/lib/purchase";
import { LEVEL1_SENTENCES } from "@/data/course-stats";
import { ScreenHeader, useLearning } from "@/components/providers";
import { useText } from "@/i18n/locale";
import { UnlockCard } from "@/components/unlock-card";
import { XU_UNLOCK } from "@/lib/unlock";
import { useQueryParam } from "@/lib/query";

function XuUnlock() {
  const topic = useQueryParam("bai");
  const level = Number(useQueryParam("cap")) || 2;
  return (
    <div>
      <ScreenHeader title={topic ? "Mở bài" : "Mở cấp"} back="/" />
      {topic ? <UnlockCard topic={topic} /> : <UnlockCard level={level} />}
    </div>
  );
}

export default function Page() {
  return XU_UNLOCK ? <XuUnlock /> : <LevelTwoUnlock />;
}

function LevelTwoUnlock() {
  const text = useText();
  const { progress, premium, unlockLevel2 } = useLearning();
  const cost = level2Cost(LEVEL1_SENTENCES, SHARE_REWARDS_ENABLED);
  const blocked = level3Cost(LEVEL1_SENTENCES, SHARE_REWARDS_ENABLED);
  return (
    <div>
      <ScreenHeader title="Mở cấp 2" back="/" />
      <div className="px-4">
        <div className="card p-4">
          <p className="text-sm text-soft">{text("Cấp 2 (HSK 2) đổi bằng xu. Cấp 3 trở đi chỉ mở bằng gói trả phí, vì xu miễn phí không bao giờ đủ ({blocked} xu).", { blocked })}</p>
          <p className="mt-3 text-3xl font-extrabold">{progress.xu}/{text("{n} xu", { n: cost })}</p>
          {MOCK_ADS_ENABLED ? (
            <p className="mt-1 text-sm text-soft">{text("Công thức: {sentences} câu cấp 1 + 10 quảng cáo × 2 + {shares}.", { sentences: LEVEL1_SENTENCES, shares: SHARE_REWARDS_ENABLED ? text("10 lần chia sẻ × 2") : text("không tính chia sẻ") })}</p>
          ) : (
            <p className="mt-1 text-sm text-soft">{text("Công thức: {sentences} câu cấp 1.", { sentences: LEVEL1_SENTENCES })}</p>
          )}
          <button type="button" className="mt-4 h-12 w-full rounded-full bg-cinnabar font-extrabold text-white" onClick={() => unlockLevel2(cost)} disabled={premium || progress.level2Unlocked || progress.xu < cost}>
            {progress.level2Unlocked || premium ? text("Đã mở") : text("Đổi xu")}
          </button>
          {PURCHASES_AVAILABLE ? (
            <Link href="/mua-goi/" className="mt-3 block text-center text-sm font-extrabold text-cinnabar">{text("Hoặc mua gói để mở mọi cấp")}</Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
