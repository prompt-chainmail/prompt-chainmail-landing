import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const COMPOSER_TEXTAREA_CLASS =
  "min-h-36 resize-y border-0 bg-transparent px-1 py-1 text-[15px] leading-6 shadow-none placeholder:text-muted-foreground/70 focus-visible:ring-0 sm:min-h-[180px] sm:px-2 sm:py-2";

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn("os-field min-h-[120px] w-full resize-y py-2", className)}
      {...props}
    />
  );
}
