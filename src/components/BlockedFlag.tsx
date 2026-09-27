import { cn } from "@/lib/utils";

type Status = "waiting" | "passed" | "blocked";

const STATUS_LABEL: Record<Status, string> = {
  waiting: "Waiting",
  passed: "safe",
  blocked: "unsafe",
};

function formatSafety(confidence: number): string {
  return `safety ${confidence.toFixed(2)}`;
}

export function BlockedFlag({
  blocked,
  confidence,
  className,
}: {
  blocked: boolean | null;
  confidence?: number;
  className?: string;
}) {
  const status: Status =
    blocked == null ? "waiting" : blocked ? "blocked" : "passed";
  const label = STATUS_LABEL[status];
  const safety =
    status !== "waiting" && confidence != null ? formatSafety(confidence) : null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={[label, safety].filter(Boolean).join(", ")}
      className={cn(
        "status-pill inline-flex items-center gap-2 overflow-hidden rounded-full border px-3 text-xs font-semibold tracking-wide",
        status === "waiting" &&
          "status-pill-waiting border-border bg-muted/50 font-medium text-muted-foreground",
        status === "passed" &&
          "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        status === "blocked" &&
          "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400",
        className,
        safety && "h-auto min-h-11 py-1.5 sm:min-h-9",
      )}
    >
      <span
        key={status}
        className={cn(
          "status-pill-dot inline-block shrink-0 rounded-full",
          status === "waiting" && "h-2 w-2 bg-muted-foreground/40",
          status === "passed" &&
            "h-2.5 w-2.5 bg-emerald-500 shadow-[0_0_8px_#10b981]",
          status === "blocked" &&
            "h-2.5 w-2.5 bg-red-500 shadow-[0_0_8px_#ef4444]",
        )}
      />
      <span key={`${status}-label`} className="status-pill-label flex flex-col items-start leading-tight">
        <span>{label}</span>
        {safety && (
          <span className="text-[10px] font-medium normal-case tracking-normal">
            {safety}
          </span>
        )}
      </span>
    </div>
  );
}
