import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-normal break-keep text-center rounded-full text-sm font-medium leading-snug transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(59,130,246,0.5)] disabled:pointer-events-none disabled:bg-surface-soft disabled:text-mute",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground active:bg-ink-deep",
        secondary:
          "border border-hairline-strong bg-canvas text-ink active:bg-surface-soft",
        onDark: "bg-on-dark text-surface-dark active:opacity-90",
        soft: "border border-hairline bg-surface-soft text-ink active:opacity-80",
        ghost: "bg-transparent text-body active:text-ink",
      },
      size: {
        default: "min-h-9 h-auto px-5 py-1.5",
        sm: "min-h-8 h-auto px-3.5 py-1 text-xs",
        lg: "min-h-10 h-auto px-6 py-2",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
