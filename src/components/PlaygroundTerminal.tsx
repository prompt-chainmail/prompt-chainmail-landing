import { cn } from "@/lib/utils";
import type { EvaluatorStatus } from "@/playground/evaluator-state";
import type { ProtectJson } from "@/playground/protect-result";

type TerminalKind = "idle" | "live" | "stale" | "error" | "offline" | "cached";

export function PlaygroundTerminal({
  status,
  kind,
  json,
  error,
}: {
  status: EvaluatorStatus;
  kind: TerminalKind;
  json?: ProtectJson;
  error?: string;
}) {
  return (
    <div className="terminal overflow-hidden rounded-xl">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2 text-[11px] uppercase tracking-wide text-[#FF7036]/80">
        <span>Output</span>
        <span>{status}</span>
      </div>
      <pre
        className={cn(
          "min-h-40 overflow-x-auto p-4 text-sm leading-6",
          kind === "stale" && "opacity-50",
        )}
      >
        {kind === "offline" && `# offline - this rivet does not run in the browser`}
        {kind === "idle" && `Standing by ...`}
        {kind === "error" && (error ? JSON.stringify({ error }, null, 2) : `# error`)}
        {(kind === "live" || kind === "stale" || kind === "cached") &&
          json &&
          JSON.stringify(json, null, 2)}
      </pre>
    </div>
  );
}
