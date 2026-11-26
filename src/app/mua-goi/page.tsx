"use client";

import { Paywall } from "@/components/paywall";
import { ScreenHeader } from "@/components/providers";

export default function Page() {
  return (
    <div>
      <ScreenHeader title="Mua gói học" back="/" />
      <Paywall />
    </div>
  );
}
