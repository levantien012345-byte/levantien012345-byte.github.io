"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-bold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinnabar focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default: "bg-cinnabar text-white shadow-[0_8px_18px_rgb(226_61_43/28%)]",
        jade: "bg-jade text-white shadow-[0_8px_18px_rgb(15_143_114/24%)]",
        gold: "bg-gold text-ink",
        outline: "border border-line bg-white text-ink",
        ghost: "bg-transparent text-ink",
      },
      size: {
        default: "h-12 px-5 text-base",
        sm: "h-10 px-3.5 text-sm",
        lg: "h-14 px-6 text-lg",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
