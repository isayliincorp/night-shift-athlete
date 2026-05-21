import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-heading uppercase tracking-wide",
  {
    variants: {
      variant: {
        default: "bg-amber-500/20 text-amber-500 border border-amber-500/30",
        blue: "bg-blue-500/20 text-blue-400 border border-blue-500/30",
        green: "bg-green-500/20 text-green-400 border border-green-500/30",
        red: "bg-red-500/20 text-red-400 border border-red-500/30",
        muted: "bg-border text-muted border border-border",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
