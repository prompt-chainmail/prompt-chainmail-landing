import { useState } from "react";
import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { PlaygroundTerminal } from "@/components/PlaygroundTerminal";
import { fetchCatalog } from "@/docs/fetch-catalog";
import { type ChainmailPresetId } from "@/playground/chainmail-presets";
import {
  fetchAttackExamples,
  pickAttackExample,
} from "@/playground/attack-examples";
import {
  readSharedInput,
  shareResultsHref,
  stacksMatch,
  stackFromSearch,
  writeSharedForge,
  writeSharedInput,
} from "@/playground/share-input";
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
import { CLASSIFIER_RIVET_IDS } from "@/playground/evaluator-state";
import { usePlaygroundEvaluator } from "@/playground/evaluator-context";
import type { ProtectResult } from "@/playground/protect-result";
import { isBlocked } from "@/playground/protect-result";
import { PlaygroundComposer } from "./PlaygroundComposer";
import { PlaygroundForgePanel } from "./PlaygroundForgePanel";

export default function PlaygroundPage() {
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: fetchCatalog,
  });
  const examples = useQuery({
    queryKey: ["attack-examples"],
    queryFn: fetchAttackExamples,
  });
  const evaluator = usePlaygroundEvaluator();
  const [searchParams, setSearchParams] = useSearchParams();
  const rivets = catalog.data?.rivets ?? [];
  const available = sortForgeableRivets(rivets.filter(isForgeableRivet));
  const selectedPreset = parseSelectedPreset(searchParams.get("chainmail"));

  const [stack, setStack] = useState<ForgeLink[]>(() => stackFromSearch(searchParams));
  const [input, setInput] = useState(() => readSharedInput(searchParams) ?? "");
  const [kind, setKind] = useState<"idle" | "live" | "stale" | "error" | "cached">(
    "idle",
  );
  const [result, setResult] = useState<ProtectResult | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [forgeOpen, setForgeOpen] = useState(false);

  const searchKey = searchParams.toString();
  const [syncedSearch, setSyncedSearch] = useState(searchKey);
  if (syncedSearch !== searchKey) {
    setSyncedSearch(searchKey);
    setInput(readSharedInput(searchParams) ?? "");
    const next = stackFromSearch(searchParams);
    setStack((current) => (stacksMatch(current, next) ? current : next));
  }

  const markStale = () => {
    if (kind === "live" || kind === "cached") {
      setKind("stale");
    }
  };

  const replaceStack = (next: ForgeLink[]) => {
    setStack(next);
    setKind("idle");
    setResult(null);
    setSearchParams((prev) => writeSharedForge(prev, next), { replace: true });
  };

  const applyStack = (next: ForgeLink[]) => {
    setStack(next);
    setSearchParams((prev) => writeSharedForge(prev, next), { replace: true });
    markStale();
  };

  const onRun = async () => {
    if (stack.length === 0 || input.trim() === "") {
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
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <h1 className="font-mono text-2xl font-semibold tracking-tight sm:text-3xl">Playground</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-7 text-muted-foreground sm:mt-4">
        Configure your own security
      </p>

      <PlaygroundComposer
        selectedPreset={selectedPreset}
        input={input}
        forgeStatus={forgeStatus}
        protectLabel={evaluator.protectLabel}
        protectDisabled={evaluator.runChainDisabled(
          stack.length > 0,
          input.trim() !== "",
        )}
        showRetry={evaluator.status === "error"}
        blocked={isBlocked(kind === "error" ? null : result)}
        confidence={
          kind === "error" ? undefined : result?.json.context.confidence
        }
        shareUrl={shareResultsHref(
          searchParams,
          typeof window === "undefined"
            ? "/#/playground"
            : `${window.location.origin}${window.location.pathname}${window.location.hash.replace(/\?.*$/, "") || "#/"}`,
        )}
        model={
          stack.some((link) => CLASSIFIER_RIVET_IDS.has(link.rivet_id))
            ? catalog.data?.model
            : undefined
        }
        onSelectPreset={(id) => {
          replaceStack(stackFromPreset(id));
        }}
        onClear={() => {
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
        randomizeDisabled={!examples.data?.length}
        onRandomize={() => {
          const next = pickAttackExample(examples.data ?? [], input);
          if (!next) {
            return;
          }
          setInput(next);
          setSearchParams((prev) => writeSharedInput(prev, next), {
            replace: true,
          });
          markStale();
        }}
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
          applyStack(appendLink(stack, makeLink(rivet_id)));
        }}
        onMove={(key, delta) => {
          applyStack(moveLink(stack, key, delta));
        }}
        onReorder={(fromKey, toKey) => {
          applyStack(reorderLinks(stack, fromKey, toKey));
        }}
        onRemove={(key) => {
          applyStack(stack.filter((item) => item.key !== key));
        }}
        onParam={(key, name, value) => {
          applyStack(setLinkParam(stack, key, name, value));
        }}
        onGate={(value) => {
          if (filterGate(stack) === undefined) {
            applyStack(
              appendLink(stack, makeLink("confidence_filter", { min_threshold: value })),
            );
            return;
          }
          applyStack(setFilterGate(stack, value));
        }}
        onShowCode={setShowCode}
        onClear={() => {
          replaceStack([]);
        }}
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
