import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Select({
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn("os-select h-10 w-full min-w-0 sm:h-8", className)}
      {...props}
    />
  );
}
