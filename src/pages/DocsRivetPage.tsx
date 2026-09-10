import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { BlockedFlag } from "@/components/BlockedFlag";
import { ModelMetaLine } from "@/components/ModelMetaLine";
import { PlaygroundTerminal } from "@/components/PlaygroundTerminal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { fetchCatalog } from "@/docs/fetch-catalog";
import { href } from "@/router/paths";
import { usePlaygroundEvaluator } from "@/playground/PlaygroundEvaluatorProvider";
import type { ProtectResult } from "@/playground/protect-result";
import { isBlocked } from "@/playground/protect-result";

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

  useEffect(() => {
    if (!rivet) {
      return;
    }
    const nextExample = rivet.examples[0];
    setInput(nextExample?.input ?? "");
    setParamText(JSON.stringify(nextExample?.params ?? {}, null, 2));
    setKind(rivet.live ? "idle" : "offline");
    setResult(null);
  }, [rivet, rivet_id]);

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
      <Link to={href("docs")} className="text-sm text-muted-foreground hover:text-foreground">
        All rivets
      </Link>
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <h1 className="font-mono text-3xl font-semibold tracking-tight">{rivet.id}</h1>
        <Badge>{rivet.group}</Badge>
        {rivet.id === "confidence_filter" && <Badge>gate</Badge>}
        <Badge>{rivet.name_ts}</Badge>
        <Badge>{rivet.name_rs}</Badge>
      </div>
      <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">{rivet.summary}</p>
      <p className="mt-3 font-mono text-xs leading-5 text-muted-foreground">
        flags: {rivet.flags.join(", ") || "—"}
      </p>
      <p className="mt-1 font-mono text-xs leading-5 text-muted-foreground">
        blocks: {rivet.blocks ? "yes" : "no"}
      </p>
      {rivet.live && !rivet.blocks && rivet.id !== "confidence_filter" && (
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          This rivet scores only. The lab run also forges{" "}
          <code className="font-mono text-[13px] text-primary">confidenceFilter</code>{" "}
          so Blocked can fire; the rivet itself does not set{" "}
          <code className="font-mono text-[13px] text-primary">blocked</code>.
        </p>
      )}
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

      <div className="mt-10 grid gap-5">
        <label className="text-sm font-medium">
          Input
          <Textarea
            className="mt-2"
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
        </label>
        <label className="text-sm font-medium">
          Params JSON
          <Textarea
            className="mt-2 min-h-24 font-sans"
            value={paramText}
            onChange={(event) => {
              setParamText(event.target.value);
              if (kind === "live" || kind === "cached") {
                setKind("stale");
              }
            }}
          />
          {!parsedParams.ok && (
            <span className="text-xs text-[#B62472]">Invalid JSON</span>
          )}
        </label>
        {rivet.live ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={evaluator.runDisabled(rivet, parsedParams.ok)}
              onClick={() => void onRun()}
            >
              {evaluator.runLabel}
            </Button>
            {evaluator.status === "error" && (
              <Button variant="outline" onClick={evaluator.retry}>
                Retry
              </Button>
            )}
            <BlockedFlag blocked={isBlocked(kind === "error" ? null : result)} />
            <ModelMetaLine model={catalog.data?.model} />
          </div>
        ) : (
          <>
            <BlockedFlag blocked={null} />
            <ModelMetaLine model={catalog.data?.model} />
          </>
        )}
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
