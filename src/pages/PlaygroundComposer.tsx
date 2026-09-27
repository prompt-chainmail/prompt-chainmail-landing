import { Cog, Share2, Shuffle } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BlockedFlag } from "@/components/BlockedFlag";
import { ModelMetaLine } from "@/components/ModelMetaLine";
import { Button } from "@/components/ui/button";
import { COMPOSER_TEXTAREA_CLASS, Textarea } from "@/components/ui/textarea";
import type { ModelMeta } from "@/docs/catalog.types";
import { copyToClipboard } from "@/lib/copy-to-clipboard";
import {
  CHAINMAIL_PRESET_IDS,
  INPUT_PLACEHOLDER,
  type ChainmailPresetId,
} from "@/playground/chainmail-presets";
import { cn } from "@/lib/utils";

const barPillClass = "h-11 shrink-0 sm:h-9";

const groupButtonClass =
  "inline-flex min-h-11 w-full flex-1 select-none items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-center text-sm leading-tight sm:min-h-9 sm:text-xs";

export function PlaygroundComposer({
  selectedPreset,
  input,
  forgeStatus,
  protectLabel,
  protectDisabled,
  showRetry,
  blocked,
  confidence,
  model,
  shareUrl,
  onSelectPreset,
  onClear,
  onInput,
  onProtect,
  onRetry,
  onOpenForge,
  onRandomize,
  randomizeDisabled,
}: {
  selectedPreset: ChainmailPresetId | null;
  input: string;
  forgeStatus: string;
  protectLabel: string;
  protectDisabled: boolean;
  showRetry: boolean;
  blocked: boolean | null;
  confidence?: number;
  shareUrl?: string;
  model?: ModelMeta;
  onSelectPreset: (id: ChainmailPresetId) => void;
  onClear: () => void;
  onInput: (value: string) => void;
  onProtect: () => void;
  onRetry: () => void;
  onOpenForge: () => void;
  onRandomize: () => void;
  randomizeDisabled: boolean;
}) {
  return (
    <section className="mt-6 sm:mt-10">
      <div className="rounded-2xl border border-border bg-card/80 shadow-sm backdrop-blur-md sm:rounded-3xl">
        <ol className="grid grid-cols-1 divide-y divide-border">
          <li className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
            <StepLabel n={1} title="Input" />
            <ButtonGroup>
              <button
                type="button"
                disabled={randomizeDisabled}
                className={cn(
                  groupButtonClass,
                  "text-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-50",
                )}
                onClick={onRandomize}
              >
                <Shuffle className="h-3.5 w-3.5 shrink-0" aria-hidden />
                Example attack input
              </button>
            </ButtonGroup>
          </li>
          <li className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
            <StepLabel n={2} title="Preset" />
            <ButtonGroup aria-label="Preset">
              {CHAINMAIL_PRESET_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={cn(
                    groupButtonClass,
                    "text-chainmail hover:bg-chainmail/10",
                    selectedPreset === id && "bg-chainmail/20 font-medium",
                  )}
                  onClick={() => {
                    if (selectedPreset === id) {
                      return;
                    }
                    onSelectPreset(id);
                  }}
                >
                  {sentenceCase(id)}
                </button>
              ))}
            </ButtonGroup>
          </li>
          <li className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
            <StepLabel n={3} title="Configure" meta={sentenceCase(forgeStatus)} />
            <ButtonGroup>
              <button
                type="button"
                aria-label={`Configure preset, ${sentenceCase(forgeStatus)}`}
                className={cn(
                  groupButtonClass,
                  "text-foreground hover:bg-muted",
                )}
                onClick={onOpenForge}
              >
                <Cog className="h-3.5 w-3.5 shrink-0" aria-hidden />
                Configure preset
              </button>
              <ShareConfigButton href={shareUrl} />
              <button
                type="button"
                className={cn(
                  groupButtonClass,
                  "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
                onClick={onClear}
              >
                Remove all rivets
              </button>
            </ButtonGroup>
          </li>
        </ol>
        <div className="border-t border-border p-3 sm:p-4">
          <Textarea
            aria-label="Input"
            placeholder={INPUT_PLACEHOLDER}
            className={COMPOSER_TEXTAREA_CLASS}
            value={input}
            onChange={(event) => onInput(event.target.value)}
            onKeyDown={(event) => {
              if (protectDisabled) {
                return;
              }
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                onProtect();
              }
            }}
          />
          <div className="flex flex-col gap-3 pt-3 sm:flex-row sm:items-center sm:gap-2">
            <ModelMetaLine model={model} layout="pill" />
            <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
              <BlockedFlag
                blocked={blocked}
                confidence={confidence}
                className={cn(barPillClass, "py-0")}
              />
              {showRetry && (
                <Button
                  variant="outline"
                  className={barPillClass}
                  onClick={onRetry}
                >
                  Retry
                </Button>
              )}
              <Button
                disabled={protectDisabled}
                className={cn(barPillClass, "flex-1 sm:flex-none")}
                onClick={onProtect}
              >
                {protectLabel}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ShareConfigButton({ href }: { href?: string }) {
  const [copied, setCopied] = useState(false);
  const reset = useRef(0);
  const shareHref = href ?? (typeof window === "undefined" ? "" : window.location.href);

  useEffect(() => {
    return () => window.clearTimeout(reset.current);
  }, []);

  return (
    <button
      type="button"
      disabled={shareHref === ""}
      className={cn(
        groupButtonClass,
        "text-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-50",
      )}
      onClick={async () => {
        if (!(await copyToClipboard(shareHref))) {
          return;
        }
        setCopied(true);
        window.clearTimeout(reset.current);
        reset.current = window.setTimeout(() => setCopied(false), 1500);
      }}
    >
      <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {copied ? "Copied" : "Share config"}
    </button>
  );
}

function ButtonGroup({
  children,
  ...props
}: {
  children: ReactNode;
  "aria-label"?: string;
}) {
  return (
    <div
      role="group"
      className="flex w-full min-w-0 rounded-full border border-border bg-background/50 p-0.5 sm:flex-1"
      {...props}
    >
      {children}
    </div>
  );
}

function StepLabel({
  n,
  title,
  meta,
}: {
  n: number;
  title: string;
  meta?: string;
}) {
  return (
    <p className="flex w-full items-center gap-2 sm:w-40 sm:shrink-0">
      <span className="sr-only">
        {n}. {title}
      </span>
      <span
        aria-hidden
        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-chainmail/15 font-mono text-[10px] font-semibold text-chainmail"
      >
        {n}
      </span>
      <span
        aria-hidden
        className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground"
      >
        {title}
      </span>
      {meta ? (
        <span className="ml-auto text-[11px] text-muted-foreground sm:ml-0">
          {meta}
        </span>
      ) : null}
    </p>
  );
}

function sentenceCase(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return trimmed;
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}
