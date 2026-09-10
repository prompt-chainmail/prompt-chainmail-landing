import { Cog } from "lucide-react";
import { BlockedFlag } from "@/components/BlockedFlag";
import { ModelMetaLine } from "@/components/ModelMetaLine";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ModelMeta } from "@/docs/catalog.types";
import {
  CHAINMAIL_PRESET_IDS,
  INPUT_PLACEHOLDER,
  type ChainmailPresetId,
} from "@/playground/chainmail-presets";
import { cn } from "@/lib/utils";

const barPillClass = "h-9 shrink-0";

const rowControlClass =
  "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm";

const chainmailPillClass = cn(
  rowControlClass,
  "border border-chainmail/45 bg-chainmail/10 text-chainmail hover:border-chainmail hover:bg-chainmail/20",
);

export function PlaygroundComposer({
  selectedPreset,
  input,
  forgeStatus,
  protectLabel,
  protectDisabled,
  showRetry,
  blocked,
  model,
  onSelectPreset,
  onClear,
  onInput,
  onProtect,
  onRetry,
  onOpenForge,
}: {
  selectedPreset: ChainmailPresetId | null;
  input: string;
  forgeStatus: string;
  protectLabel: string;
  protectDisabled: boolean;
  showRetry: boolean;
  blocked: boolean | null;
  model?: ModelMeta;
  onSelectPreset: (id: ChainmailPresetId) => void;
  onClear: () => void;
  onInput: (value: string) => void;
  onProtect: () => void;
  onRetry: () => void;
  onOpenForge: () => void;
}) {
  return (
    <section className="mt-10">
      <p className="text-sm text-muted-foreground">
        Select a preset chainmail: basic, advanced, or strict, or create
        your own.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {CHAINMAIL_PRESET_IDS.map((id) => (
          <button
            key={id}
            type="button"
            className={cn(
              chainmailPillClass,
              selectedPreset === id && "border-chainmail bg-chainmail/25",
            )}
            onClick={() => {
              if (selectedPreset === id) {
                return;
              }
              onSelectPreset(id);
            }}
          >
            {id}
          </button>
        ))}
        <Button
          type="button"
          variant="outline"
          aria-label="Configure forge"
          className={rowControlClass}
          onClick={onOpenForge}
        >
          <Cog className="h-4 w-4" aria-hidden />
          Configure forge
          <span className="text-muted-foreground">{forgeStatus}</span>
        </Button>
        <button
          type="button"
          className={cn(
            rowControlClass,
            "border border-border bg-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground",
          )}
          onClick={onClear}
        >
          clear
        </button>
      </div>
      <div className="mt-6 rounded-3xl border border-border bg-card/70 p-3 shadow-sm backdrop-blur-md">
        <Textarea
          aria-label="Input"
          placeholder={INPUT_PLACEHOLDER}
          className="min-h-[180px] resize-y border-0 bg-transparent px-3 py-3 text-[15px] leading-6 shadow-none placeholder:text-muted-foreground/70 focus-visible:ring-0"
          value={input}
          onChange={(event) => onInput(event.target.value)}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
              onProtect();
            }
          }}
        />
        <div className="flex flex-wrap items-center gap-2 px-2 pb-1 pt-2">
          <ModelMetaLine model={model} layout="pill" />
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <BlockedFlag blocked={blocked} className={cn(barPillClass, "py-0")} />
            {showRetry && (
              <Button variant="outline" className={barPillClass} onClick={onRetry}>
                Retry
              </Button>
            )}
            <Button
              disabled={protectDisabled}
              className={barPillClass}
              onClick={onProtect}
            >
              {protectLabel}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
