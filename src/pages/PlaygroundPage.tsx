import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { PlaygroundTerminal } from "@/components/PlaygroundTerminal";
import { fetchCatalog } from "@/docs/fetch-catalog";
import {
  parseChainmailPreset,
  type ChainmailPresetId,
} from "@/playground/chainmail-presets";
import { readSharedInput, writeSharedInput } from "@/playground/share-input";
import {
  filterGate,
  appendLink,
  isForgeableRivet,
  makeLink,
  sortForgeableRivets,
  moveLink,
  setFilterGate,
  setLinkParam,
  stackFromPreset,
  reorderLinks,
  type ForgeLink,
} from "@/playground/forge-stack";
import { usePlaygroundEvaluator } from "@/playground/PlaygroundEvaluatorProvider";
import type { ProtectResult } from "@/playground/protect-result";
import { isBlocked } from "@/playground/protect-result";
import { PlaygroundComposer } from "./PlaygroundComposer";
import { PlaygroundForgePanel } from "./PlaygroundForgePanel";

export default function PlaygroundPage() {
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: fetchCatalog,
  });
  const evaluator = usePlaygroundEvaluator();
  const [searchParams, setSearchParams] = useSearchParams();
  const rivets = catalog.data?.rivets ?? [];
  const available = sortForgeableRivets(rivets.filter(isForgeableRivet));
  const selectedPreset = parseSelectedPreset(searchParams.get("chainmail"));

  const [stack, setStack] = useState<ForgeLink[]>(() => {
    const seeded = searchParams.get("chainmail");
    return seeded ? stackFromPreset(parseChainmailPreset(seeded)) : [];
  });
  const [input, setInput] = useState(() => readSharedInput(searchParams) ?? "");
  const [kind, setKind] = useState<"idle" | "live" | "stale" | "error" | "cached">(
    "idle",
  );
  const [result, setResult] = useState<ProtectResult | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [forgeOpen, setForgeOpen] = useState(false);

  useEffect(() => {
    setInput(readSharedInput(searchParams) ?? "");
  }, [searchParams]);

  const markStale = () => {
    if (kind === "live" || kind === "cached") {
      setKind("stale");
    }
  };

  const replaceStack = (next: ForgeLink[]) => {
    setStack(next);
    setKind("idle");
    setResult(null);
  };

  const onRun = async () => {
    if (stack.length === 0) {
      return;
    }
    try {
      const next = await evaluator.runChain(
        stack.map((link) => ({ rivet_id: link.rivet_id, params: link.params })),
        input,
      );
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

  const forgeStatus =
    stack.length === 0
      ? "empty"
      : `${stack.length} rivet${stack.length === 1 ? "" : "s"}`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="font-mono text-3xl font-semibold tracking-tight">Playground</h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
        Configure your own security
      </p>

      <PlaygroundComposer
        selectedPreset={selectedPreset}
        input={input}
        forgeStatus={forgeStatus}
        protectLabel={evaluator.protectLabel}
        protectDisabled={evaluator.runChainDisabled(stack.length > 0)}
        showRetry={evaluator.status === "error"}
        blocked={isBlocked(kind === "error" ? null : result)}
        model={catalog.data?.model}
        onSelectPreset={(id) => {
          setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set("chainmail", id);
            return next;
          });
          replaceStack(stackFromPreset(id));
        }}
        onClear={() => {
          setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.delete("chainmail");
            return next;
          });
          replaceStack([]);
        }}
        onInput={(value) => {
          setInput(value);
          setSearchParams((prev) => writeSharedInput(prev, value), {
            replace: true,
          });
          markStale();
        }}
        onProtect={() => void onRun()}
        onRetry={evaluator.retry}
        onOpenForge={() => setForgeOpen(true)}
      />

      <div className="mt-6">
        <PlaygroundTerminal
          status={evaluator.status}
          kind={kind}
          json={result?.json}
          error={result?.error}
        />
      </div>

      <PlaygroundForgePanel
        open={forgeOpen}
        available={available}
        rivets={rivets}
        stack={stack}
        showCode={showCode}
        onClose={() => setForgeOpen(false)}
        onAdd={(rivet_id) => {
          setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.delete("chainmail");
            return next;
          });
          setStack((current) => appendLink(current, makeLink(rivet_id)));
          markStale();
        }}
        onMove={(key, delta) => {
          setStack((current) => moveLink(current, key, delta));
          markStale();
        }}
        onReorder={(fromKey, toKey) => {
          setStack((current) => reorderLinks(current, fromKey, toKey));
          markStale();
        }}
        onRemove={(key) => {
          setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.delete("chainmail");
            return next;
          });
          setStack((current) => current.filter((item) => item.key !== key));
          markStale();
        }}
        onParam={(key, name, value) => {
          setStack((current) => setLinkParam(current, key, name, value));
          markStale();
        }}
        onGate={(value) => {
          setStack((current) => {
            if (filterGate(current) === undefined) {
              return appendLink(
                current,
                makeLink("confidence_filter", { min_threshold: value }),
              );
            }
            return setFilterGate(current, value);
          });
          markStale();
        }}
        onShowCode={setShowCode}
      />
    </div>
  );
}

function parseSelectedPreset(value: string | null): ChainmailPresetId | null {
  if (value === "basic" || value === "advanced" || value === "strict") {
    return value;
  }
  return null;
}
