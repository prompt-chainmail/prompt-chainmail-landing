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
      className={cn(
        "flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      {...props}
    />
  );
}
