import * as React from "react";
import { cn } from "@/lib/utils";

interface SeparatorProps extends React.HTMLAttributes<HTMLDivElement> {
  strong?: boolean;
}

const Separator = React.forwardRef<HTMLDivElement, SeparatorProps>(
  ({ className, strong = false, ...props }, ref) => (
    <div
      ref={ref}
      role="separator"
      className={cn(
        "h-px w-full shrink-0",
        strong ? "bg-hairline-strong" : "bg-hairline",
        className
      )}
      {...props}
    />
  )
);
Separator.displayName = "Separator";

export { Separator };
