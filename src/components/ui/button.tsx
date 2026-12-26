import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "jelly-btn inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-grad-brand text-on-color border border-white/25 shadow-[0_10px_24px_-12px_oklch(0.58_0.195_236/70%),inset_0_1.5px_0_oklch(1_0_0/55%)] hover:brightness-108 hover:shadow-glow",
        destructive:
          "bg-destructive text-destructive-foreground border border-white/15 shadow-[0_8px_20px_-10px_oklch(0.56_0.22_18/60%),inset_0_1px_0_oklch(1_0_0/30%)] hover:bg-destructive/92",
        outline:
          "glass-pill text-foreground hover:border-brand/45 hover:bg-accent/70 hover:text-accent-foreground",
        secondary:
          "bg-secondary/85 text-secondary-foreground border border-white/40 backdrop-blur-md shadow-sm hover:bg-secondary",
        glass:
          "border border-white/35 bg-white/14 text-on-color backdrop-blur-xl shadow-[inset_0_1px_0_oklch(1_0_0/55%),0_10px_28px_-14px_oklch(0.2_0.08_245/55%)] hover:bg-white/24",
        ghost: "hover:bg-accent/65 hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        xs: "h-6 gap-1 rounded-lg px-2 text-xs [&_svg]:size-3",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-11 rounded-2xl px-7 text-sm font-semibold",
        icon: "h-9 w-9",
        "icon-xs": "h-6 w-6 rounded-lg [&_svg]:size-3",
        "icon-sm": "h-8 w-8 rounded-lg",
        "icon-lg": "h-10 w-10 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
