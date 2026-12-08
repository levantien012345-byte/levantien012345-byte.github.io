"use client";

import { Paywall } from "@/components/paywall";
import { ScreenHeader } from "@/components/providers";
import { XU_UNLOCK } from "@/lib/unlock";

export default function Page() {
  return (
    <div>
      <ScreenHeader title={XU_UNLOCK ? "Mở bằng xu" : "Mua gói học"} back="/" />
      <Paywall />
    </div>
  );
}
