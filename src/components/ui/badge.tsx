import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium leading-none whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-black bg-black text-white",
        soft: "border-[#e5e5e5] bg-[#fafafa] text-black",
        outline: "border-[#e5e5e5] bg-white text-[#525252]",
        dark: "border-[#171717] bg-[#171717] text-white",
        transparent: "border-emerald-200 bg-emerald-50 text-emerald-800",
        partial: "border-amber-200 bg-amber-50 text-amber-800",
        blocked: "border-rose-200 bg-rose-50 text-rose-800",
        reflected: "border-sky-200 bg-sky-50 text-sky-800",
      },
    },
    defaultVariants: {
      variant: "soft",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
