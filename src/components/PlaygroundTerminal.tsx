import { CopyButton } from "@/components/CopyToClipboard";
import { cn } from "@/lib/utils";
import type { EvaluatorStatus } from "@/playground/evaluator-state";
import type { ProtectJson } from "@/playground/protect-result";

type TerminalKind = "idle" | "live" | "stale" | "error" | "offline" | "cached";

export function terminalOutput({
  kind,
  json,
  error,
}: {
  kind: TerminalKind;
  json?: ProtectJson;
  error?: string;
}): string {
  if (kind === "offline") {
    return `# offline - this rivet does not run in the browser`;
  }
  if (kind === "idle") {
    return `Standing by ...`;
  }
  if (kind === "error") {
    return error ? JSON.stringify({ error }, null, 2) : `# error`;
  }
  if ((kind === "live" || kind === "stale" || kind === "cached") && json) {
    return JSON.stringify(json, null, 2);
  }
  return "";
}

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
  const output = terminalOutput({ kind, json, error });
  return (
    <div className="terminal overflow-hidden rounded-xl">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2 text-[11px] uppercase tracking-wide text-[#FF7036]/80">
        <span>Output</span>
        <span className="inline-flex items-center gap-1.5 normal-case">
          <span className="uppercase tracking-wide">{status}</span>
          <CopyButton
            text={output}
            label="Copy output"
            className="text-[#FF7036]/80 hover:bg-white/10 hover:text-[#FF7036]"
          />
        </span>
      </div>
      <pre
        className={cn(
          "min-h-40 overflow-x-auto p-4 text-sm leading-6",
          kind === "stale" && "opacity-50",
        )}
      >
        {output}
      </pre>
    </div>
  );
}
