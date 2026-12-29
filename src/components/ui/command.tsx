import { Command as CommandPrimitive } from "cmdk";
import { Search } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Command({
  className,
  ...props
}: ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      className={cn("flex h-full w-full flex-col overflow-hidden", className)}
      {...props}
    />
  );
}

export function CommandInput({
  className,
  ...props
}: ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div className="border-b border-border/80 bg-muted/50 px-3 py-3">
      <label className="os-field flex h-10 items-center gap-2 px-2 sm:h-8">
        <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <CommandPrimitive.Input
          className={cn(
            "h-full w-full bg-transparent font-[family-name:var(--font-control)] text-[13px] outline-none placeholder:text-muted-foreground",
            className,
          )}
          {...props}
        />
      </label>
    </div>
  );
}

export function CommandList({
  className,
  ...props
}: ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      className={cn("overflow-y-auto p-2", className)}
      {...props}
    />
  );
}

export function CommandItem({
  className,
  ...props
}: ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      className={cn(
        "cursor-pointer rounded-md px-3 py-2 font-mono text-[13px] leading-6 text-muted-foreground outline-none",
        "data-[selected=true]:bg-primary/10 data-[selected=true]:text-foreground",
        "hover:bg-muted hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export const CommandEmpty = CommandPrimitive.Empty;
export const CommandGroup = CommandPrimitive.Group;
