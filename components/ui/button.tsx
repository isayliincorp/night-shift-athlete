"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-body font-medium transition-all duration-150 disabled:pointer-events-none disabled:opacity-40 active:scale-95 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-amber-500 text-black hover:bg-amber-400 font-semibold",
        secondary: "bg-surface border border-border text-white hover:border-[#3a3a42]",
        ghost: "text-white hover:bg-surface",
        danger: "bg-red-500 text-white hover:bg-red-400",
        outline: "border border-border text-white hover:bg-surface",
        success: "bg-green-500 text-white hover:bg-green-400",
      },
      size: {
        sm: "h-9 px-3 text-sm rounded-md",
        default: "h-11 px-5 text-sm rounded-lg",
        lg: "h-12 px-8 text-base rounded-lg",
        icon: "h-11 w-11 rounded-lg",
        "icon-sm": "h-9 w-9 rounded-md",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />
  )
);
Button.displayName = "Button";

export { Button, buttonVariants };
