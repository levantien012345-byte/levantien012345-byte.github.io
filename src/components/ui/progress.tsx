"use client";

import * as ProgressPrimitive from "@radix-ui/react-progress";
import { cn } from "@/lib/utils";

export function Progress({
  value,
  className,
  indicatorClassName,
}: {
  value: number;
  className?: string;
  indicatorClassName?: string;
}) {
  const width = Math.max(0, Math.min(100, value));
  return (
    <ProgressPrimitive.Root className={cn("relative h-2.5 overflow-hidden rounded-full bg-[#f3e0d0]", className)}>
      <ProgressPrimitive.Indicator
        className={cn("h-full bg-gold transition-[width]", indicatorClassName)}
        style={{ width: `${width}%` }}
      />
    </ProgressPrimitive.Root>
  );
}
