import { cn } from "@/lib/utils";

export function BlockedFlag({
  blocked,
  className,
}: {
  blocked: boolean | null;
  className?: string;
}) {
  if (blocked == null) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-muted-foreground",
          className,
        )}
      >
        <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
        Waiting
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold tracking-wide",
        blocked
          ? "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
          : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        className,
      )}
    >
      <span
        className={cn(
          "h-2.5 w-2.5 rounded-full",
          blocked ? "bg-red-500 shadow-[0_0_8px_#ef4444]" : "bg-emerald-500 shadow-[0_0_8px_#10b981]",
        )}
      />
      {blocked ? "Blocked" : "Passed"}
    </div>
  );
}
