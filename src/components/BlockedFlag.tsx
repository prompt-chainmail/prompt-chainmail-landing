import { useEffect, useRef, useState } from "react";
import { copyToClipboard } from "@/lib/copy-to-clipboard";
import { cn } from "@/lib/utils";

type Status = "waiting" | "passed" | "blocked";

const STATUS_LABEL: Record<Status, string> = {
  waiting: "Waiting",
  passed: "Passed",
  blocked: "Blocked",
};

export function BlockedFlag({
  blocked,
  output,
  className,
}: {
  blocked: boolean | null;
  output?: string;
  className?: string;
}) {
  const status: Status =
    blocked == null ? "waiting" : blocked ? "blocked" : "passed";
  const label = STATUS_LABEL[status];
  const copyText = output?.trim() ?? "";
  const canCopy = status !== "waiting" && copyText !== "";
  const [copied, setCopied] = useState(false);
  const reset = useRef(0);

  useEffect(() => {
    return () => window.clearTimeout(reset.current);
  }, []);

  useEffect(() => {
    setCopied(false);
  }, [status, copyText]);

  return (
    <button
      type="button"
      aria-live="polite"
      aria-label={canCopy ? `${label}, Copy output` : label}
      disabled={!canCopy}
      className={cn(
        "status-pill inline-flex items-center gap-2 rounded-full border px-3 text-xs font-semibold tracking-wide",
        status === "waiting" &&
          "border-border bg-muted/50 font-medium text-muted-foreground",
        status === "passed" &&
          "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        status === "blocked" &&
          "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400",
        canCopy && "cursor-pointer hover:brightness-110 active:scale-[0.98]",
        "disabled:cursor-default disabled:opacity-100",
        className,
      )}
      onClick={async () => {
        if (!canCopy) {
          return;
        }
        if (!(await copyToClipboard(copyText))) {
          return;
        }
        setCopied(true);
        window.clearTimeout(reset.current);
        reset.current = window.setTimeout(() => setCopied(false), 1500);
      }}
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
      <span key={`${status}-label`} className="status-pill-label">
        {copied ? "Copied" : label}
      </span>
    </button>
  );
}
