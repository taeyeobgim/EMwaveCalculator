import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const inputVariants = cva(
  "flex w-full rounded-full transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#a3a3a3] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(59,130,246,0.5)] disabled:cursor-not-allowed disabled:bg-[#fafafa] disabled:text-[#a3a3a3]",
  {
    variants: {
      variant: {
        default:
          "h-10 border border-[#e5e5e5] bg-white px-4 py-2 text-base text-black focus-visible:border-black",
        search:
          "h-9 border border-transparent bg-[#fafafa] px-4 py-2 text-sm text-black focus-visible:border-[#e5e5e5] focus-visible:bg-white",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    VariantProps<typeof inputVariants> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, variant, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(inputVariants({ variant, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input, inputVariants };
