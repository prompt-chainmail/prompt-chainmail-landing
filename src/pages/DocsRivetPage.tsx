import { ArrowLeft, Info } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { BlockedFlag } from "@/components/BlockedFlag";
import { ModelMetaLine } from "@/components/ModelMetaLine";
import { PlaygroundTerminal } from "@/components/PlaygroundTerminal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { COMPOSER_TEXTAREA_CLASS, Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { fetchCatalog } from "@/docs/fetch-catalog";
import { href } from "@/router/paths";
import { usePlaygroundEvaluator } from "@/playground/evaluator-context";
import { CLASSIFIER_RIVET_IDS } from "@/playground/evaluator-state";
import type { ProtectResult } from "@/playground/protect-result";
import { isBlocked } from "@/playground/protect-result";
import type { RivetEntry } from "@/docs/catalog.types";

const HIDDEN_FLAGS = new Set(["classifier_unavailable"]);

const CLASSIFIER_BACKED_TIP = "Yes when this rivet uses the classifier.";

const BLOCKS_TIP = "Yes when this rivet can block the request.";

function InfoTip({ label, text }: { label: string; text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex text-muted-foreground hover:text-foreground"
          aria-label={label}
        >
          <Info className="h-3.5 w-3.5" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  );
}

function MetaRow({
  label,
  tip,
  children,
}: {
  label: string;
  tip?: { label: string; text: string };
  children: ReactNode;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-[11rem_1fr] sm:items-center sm:gap-6"
    >
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <span>{label}</span>
        {tip && <InfoTip label={tip.label} text={tip.text} />}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function RivetMeta({
  rivet,
  classifierBacked,
}: {
  rivet: RivetEntry;
  classifierBacked: boolean;
}) {
  const flags = rivet.flags.filter((flag) => !HIDDEN_FLAGS.has(flag));
  return (
    <div className="mt-4 divide-y divide-border border-y border-border">
      <MetaRow label="Flags">
        {flags.length === 0 ? (
          <span className="text-xs text-muted-foreground">—</span>
        ) : (
          <div className="flex flex-wrap gap-2">
            {flags.map((flag) => (
              <Badge key={flag}>{flag}</Badge>
            ))}
          </div>
        )}
      </MetaRow>
      <MetaRow
        label="Classifier backed"
        tip={{ label: "About classifier backed", text: CLASSIFIER_BACKED_TIP }}
      >
        <div className="flex items-center gap-2">
          <p className="font-mono text-xs text-foreground">
            {classifierBacked ? "yes" : "no"}
          </p>
          {classifierBacked ? (
            <Link
              to={href("classifier")}
              className="text-xs text-primary hover:underline"
            >
              Learn more
            </Link>
          ) : null}
        </div>
      </MetaRow>
      <MetaRow label="Blocks" tip={{ label: "About blocks", text: BLOCKS_TIP }}>
        <p className="font-mono text-xs text-foreground">{rivet.blocks ? "yes" : "no"}</p>
      </MetaRow>
    </div>
  );
}

export default function DocsRivetPage() {
  const { rivet_id = "" } = useParams();
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: fetchCatalog,
  });
  const rivet = catalog.data?.rivets.find((item) => item.id === rivet_id);
  const evaluator = usePlaygroundEvaluator();

  const [input, setInput] = useState("");
  const [paramText, setParamText] = useState("{}");
  const [kind, setKind] = useState<
    "idle" | "live" | "stale" | "error" | "offline" | "cached"
  >("idle");
  const [result, setResult] = useState<ProtectResult | null>(null);

  const [exampleFor, setExampleFor] = useState<RivetEntry | undefined>(undefined);
  if (rivet && exampleFor !== rivet) {
    setExampleFor(rivet);
    const nextExample = rivet.examples[0];
    setInput(nextExample?.input ?? "");
    setParamText(JSON.stringify(nextExample?.params ?? {}, null, 2));
    setKind(rivet.live ? "idle" : "offline");
    setResult(null);
  }

  const parsedParams = useMemo(() => {
    try {
      const value = JSON.parse(paramText || "{}") as Record<string, unknown>;
      return { ok: true as const, value };
    } catch {
      return { ok: false as const, value: {} };
    }
  }, [paramText]);

  if (catalog.isSuccess && !rivet) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <h1 className="text-2xl font-semibold">Unknown rivet</h1>
        <Link className="mt-4 inline-block text-primary" to={href("docs")}>
          Back to docs
        </Link>
      </div>
    );
  }

  if (!rivet) {
    return <div className="px-4 py-20 text-muted-foreground">Loading catalog…</div>;
  }

  const classifierBacked = CLASSIFIER_RIVET_IDS.has(rivet.id);
  const blocked = isBlocked(kind === "error" ? null : result);
  const showRivetStatus = classifierBacked || blocked !== null;

  const onRun = async () => {
    if (!parsedParams.ok) {
      return;
    }
    try {
      const next = await evaluator.run(rivet, input, parsedParams.value);
      setResult(next);
      setKind(next.fromCache ? "cached" : "live");
    } catch (error) {
      setKind("error");
      setResult(
        result
          ? { ...result, error: error instanceof Error ? error.message : String(error) }
          : null,
      );
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link
        to={href("docs")}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        All rivets
      </Link>
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <h1 className="font-mono text-3xl font-semibold tracking-tight">{rivet.id}</h1>
        {rivet.id === "confidence_filter" && <Badge>gate</Badge>}
      </div>
      <RivetMeta rivet={rivet} classifierBacked={classifierBacked} />
      <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">{rivet.summary}</p>
      {rivet.id === "confidence_filter" && (
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Trust gate. Sets{" "}
          <code className="font-mono text-[13px] text-primary">blocked</code>{" "}
          when leftover confidence is below the min (strictly{" "}
          <code className="font-mono text-[13px] text-primary">&lt;</code>
          ). Absent from the chain, detectors only add flags.
        </p>
      )}
      {rivet.id === "rate_limit" && (
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Quota filter. Sets{" "}
          <code className="font-mono text-[13px] text-primary">blocked</code>{" "}
          when the request cap is hit, not from leftover trust.
        </p>
      )}

      <div className="mt-10 rounded-2xl border border-border bg-card/80 shadow-sm backdrop-blur-md sm:rounded-3xl">
        <div className="flex items-center p-3 sm:p-4">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Input
          </span>
        </div>
        <div className="border-t border-border p-3 sm:p-4">
          <Textarea
            aria-label="Input"
            className={COMPOSER_TEXTAREA_CLASS}
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              if (kind === "live" || kind === "cached") {
                setKind("stale");
              }
            }}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                void onRun();
              }
            }}
          />
        </div>
        <div className="flex items-center border-t border-border p-3 sm:p-4">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Params JSON
          </span>
        </div>
        <div className="border-t border-border p-3 sm:p-4">
          <Textarea
            aria-label="Params JSON"
            className={cn(COMPOSER_TEXTAREA_CLASS, "min-h-24 sm:min-h-[120px]")}
            value={paramText}
            onChange={(event) => {
              setParamText(event.target.value);
              if (kind === "live" || kind === "cached") {
                setKind("stale");
              }
            }}
          />
          {!parsedParams.ok && (
            <p className="px-1 pt-2 text-xs text-[#B62472] sm:px-2">Invalid JSON</p>
          )}
          {rivet.live ? (
            <div className="flex flex-col gap-3 pt-3 sm:flex-row sm:items-center sm:gap-2">
              {classifierBacked && (
                <ModelMetaLine model={catalog.data?.model} layout="pill" />
              )}
              <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
                {showRivetStatus && (
                  <BlockedFlag
                    blocked={blocked}
                    confidence={
                      kind === "error" ? undefined : result?.json.context.confidence
                    }
                    className="h-11 shrink-0 py-0 sm:h-9"
                  />
                )}
                {evaluator.status === "error" && (
                  <Button
                    variant="outline"
                    className="h-11 shrink-0 sm:h-9"
                    onClick={evaluator.retry}
                  >
                    Retry
                  </Button>
                )}
                <Button
                  disabled={evaluator.runDisabled(rivet, parsedParams.ok)}
                  className="h-11 flex-1 shrink-0 sm:h-9 sm:flex-none"
                  onClick={() => void onRun()}
                >
                  {evaluator.runLabel}
                </Button>
              </div>
            </div>
          ) : (
            classifierBacked && (
              <div className="pt-3">
                <ModelMetaLine model={catalog.data?.model} layout="pill" />
              </div>
            )
          )}
        </div>
      </div>
      <div className="mt-5">
        <PlaygroundTerminal
          status={evaluator.status}
          kind={rivet.live ? kind : "offline"}
          json={result?.json}
          error={result?.error}
        />
      </div>
    </div>
  );
}
