import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-[6px] font-[family-name:var(--font-control)] text-[13px] font-medium leading-none tracking-normal transition-[background-color,border-color,box-shadow,filter,color] disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[color-mix(in_oklab,var(--ring)_45%,transparent)]",
  {
    variants: {
      variant: {
        default:
          "border border-transparent bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] hover:brightness-[1.04] active:brightness-95",
        outline:
          "border border-border bg-background text-foreground shadow-[0_0.5px_1px_rgba(18,16,14,0.08)] hover:bg-muted active:bg-muted/80 dark:shadow-[0_0.5px_1px_rgba(0,0,0,0.35)]",
        ghost:
          "border border-transparent bg-transparent text-foreground hover:bg-muted active:bg-muted/80",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-3 sm:h-8",
        sm: "h-9 px-2.5 text-xs sm:h-7",
        icon: "h-10 w-10 sm:h-8 sm:w-8",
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
}: ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
