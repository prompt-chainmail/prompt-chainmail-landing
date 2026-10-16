import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { CopyToClipboard } from "@/components/CopyToClipboard";
import { RivetTooltip } from "@/components/RivetTooltip";
import { SyntaxCode } from "@/components/SyntaxCode";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import type { RivetEntry } from "@/docs/catalog.types";
import {
  filterGate,
  forgeSource,
  FORGE_LANGS,
  nameTsFor,
  paramNamesFor,
  type ForgeLang,
  type ForgeLink,
} from "@/playground/forge-stack";
import {
  gatePillClass,
  gatePillIdleClass,
  isTrustGate,
  rivetPillClass,
  rivetPillSelectedClass,
} from "@/components/rivet-pills";
import { cn } from "@/lib/utils";

function parseNumber(raw: string): number | undefined {
  if (raw.trim() === "") {
    return undefined;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

function ParamField({
  name,
  value,
  onChange,
  label,
}: {
  name: string;
  value: number | undefined;
  onChange: (next: number | undefined) => void;
  label: string;
}) {
  const stepped = name.includes("threshold");
  return (
    <label className="inline-flex items-center gap-1 text-primary/80">
      <span className="sr-only">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        aria-label={label}
        step={stepped ? 0.05 : 1}
        min={stepped ? 0 : 1}
        max={stepped ? 1 : undefined}
        className="h-5 w-14 rounded-md border border-primary/30 bg-background/70 px-1 text-center font-mono text-[11px] leading-none text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        value={value ?? ""}
        placeholder={name === "max_threshold" ? "max" : undefined}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => onChange(parseNumber(event.target.value))}
      />
    </label>
  );
}

function ForgeRow({
  link,
  rivets,
  index,
  total,
  onMove,
  onRemove,
  onParam,
}: {
  link: ForgeLink;
  rivets: RivetEntry[];
  index: number;
  total: number;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
  onParam: (name: string, value: number | undefined) => void;
}) {
  const name_ts = nameTsFor(link.rivet_id, rivets);
  const names = paramNamesFor(link.rivet_id);
  const summary =
    rivets.find((rivet) => rivet.id === link.rivet_id)?.summary ?? "";
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: link.key });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex h-8 items-center gap-1 font-mono text-xs",
        isDragging && "z-10 opacity-70",
      )}
    >
      <button
        type="button"
        className="inline-flex h-8 w-6 cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground active:cursor-grabbing"
        aria-label={`Drag ${name_ts}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-3.5 w-3.5" aria-hidden />
      </button>
      <span
        className={cn(
          isTrustGate(link.rivet_id) ? gatePillClass : rivetPillClass,
          "h-8 gap-0 overflow-hidden p-0",
          !isTrustGate(link.rivet_id) && "hover:bg-primary/10",
        )}
      >
        <RivetTooltip description={summary}>
          <span className="inline-flex h-full items-center gap-1.5 px-3">
            <span>{name_ts}</span>
            {names.length > 0 && <span>(</span>}
            {names.map((name, i) => (
              <span key={name} className="inline-flex items-center">
                {i > 0 && <span className="mr-1 text-primary/60">,</span>}
                <ParamField
                  name={name}
                  value={link.params[name]}
                  label={`${name_ts} ${name}`}
                  onChange={(value) => onParam(name, value)}
                />
              </span>
            ))}
            {names.length > 0 && <span>)</span>}
          </span>
        </RivetTooltip>
        <span
          className={cn(
            "inline-flex h-full items-stretch border-l",
            isTrustGate(link.rivet_id) ? "border-primary-foreground/30" : "border-primary/30",
          )}
        >
          <button
            type="button"
            className="px-2 hover:bg-foreground/10 disabled:opacity-30"
            aria-label={`Move ${name_ts} up`}
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            ↑
          </button>
          <button
            type="button"
            className="border-l border-inherit px-2 hover:bg-foreground/10 disabled:opacity-30"
            aria-label={`Move ${name_ts} down`}
            disabled={index === total - 1}
            onClick={() => onMove(1)}
          >
            ↓
          </button>
          <button
            type="button"
            className="border-l border-inherit px-2 hover:bg-foreground/10"
            aria-label={`Remove ${name_ts}`}
            onClick={onRemove}
          >
            ×
          </button>
        </span>
      </span>
    </li>
  );
}

function ForgeList({
  stack,
  rivets,
  onMove,
  onRemove,
  onParam,
  onReorder,
}: {
  stack: ForgeLink[];
  rivets: RivetEntry[];
  onMove: (key: string, delta: -1 | 1) => void;
  onRemove: (key: string) => void;
  onParam: (key: string, name: string, value: number | undefined) => void;
  onReorder: (fromKey: string, toKey: string) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (event: DragEndEvent) => {
    const overId = event.over?.id;
    if (!overId || event.active.id === overId) {
      return;
    }
    onReorder(String(event.active.id), String(overId));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext
        items={stack.map((link) => link.key)}
        strategy={verticalListSortingStrategy}
      >
        <ol className="flex flex-col items-start gap-2">
          {stack.map((link, index) => (
            <ForgeRow
              key={link.key}
              link={link}
              rivets={rivets}
              index={index}
              total={stack.length}
              onMove={(delta) => onMove(link.key, delta)}
              onRemove={() => onRemove(link.key)}
              onParam={(name, value) => onParam(link.key, name, value)}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

const toolbarItemClass =
  "inline-flex h-7 select-none items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground";

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-border/70 px-5 py-5 last:border-b-0">
      <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-primary">
        {n}. {title}
      </h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function PlaygroundForgePanel({
  open,
  available,
  rivets,
  stack,
  showCode,
  onClose,
  onAdd,
  onMove,
  onRemove,
  onParam,
  onReorder,
  onGate,
  onShowCode,
  onClear,
}: {
  open: boolean;
  available: RivetEntry[];
  rivets: RivetEntry[];
  stack: ForgeLink[];
  showCode: boolean;
  onClose: () => void;
  onAdd: (rivet_id: string) => void;
  onMove: (key: string, delta: -1 | 1) => void;
  onRemove: (key: string) => void;
  onParam: (key: string, name: string, value: number | undefined) => void;
  onReorder: (fromKey: string, toKey: string) => void;
  onGate: (value: number) => void;
  onShowCode: (next: boolean) => void;
  onClear: () => void;
}) {
  const [lang, setLang] = useState<ForgeLang>("ts");
  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const gate = filterGate(stack) ?? 0.6;
  const code = forgeSource(stack, rivets, lang);

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Close forge"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="forge-panel-title"
        className="absolute inset-y-0 right-0 flex w-[min(100%,44rem)] flex-col border-l border-border bg-background shadow-2xl"
      >
        <div className="border-b border-border">
          <div className="flex items-center justify-between px-5 py-3">
            <h2
              id="forge-panel-title"
              className="text-xs font-medium uppercase tracking-[0.16em] text-primary"
            >
              forge
            </h2>
            <button
              type="button"
              className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={onClose}
            >
              Close
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 pb-3">
            <label className={toolbarItemClass}>
              gate
              <ParamField
                name="min_threshold"
                value={gate}
                label="gate min_threshold"
                onChange={(value) => {
                  if (value === undefined) {
                    return;
                  }
                  onGate(value);
                }}
              />
            </label>
            <label className={toolbarItemClass}>
              code
              <Switch
                checked={showCode}
                onCheckedChange={onShowCode}
                aria-label="Show code output"
              />
            </label>
            <button
              type="button"
              className={cn(
                toolbarItemClass,
                "ml-auto rounded-md px-1.5 font-medium normal-case tracking-normal hover:bg-muted hover:text-foreground disabled:opacity-30",
              )}
              disabled={stack.length === 0}
              onClick={onClear}
            >
              Remove all rivets
            </button>
          </div>
        </div>
        <ScrollArea className="min-h-0 flex-1">
          <Step n={1} title="Add rivets">
            <div className="flex flex-wrap gap-2">
              {available.map((rivet) => {
                const selected = stack.some((link) => link.rivet_id === rivet.id);
                const gate = isTrustGate(rivet.id);
                return (
                <RivetTooltip key={rivet.id} description={rivet.summary}>
                  <button
                    type="button"
                    className={cn(
                      gate ? gatePillClass : rivetPillClass,
                      selected && !gate && rivetPillSelectedClass,
                      !selected && gate && gatePillIdleClass,
                    )}
                    aria-label={`Add ${rivet.name_ts}`}
                    aria-pressed={selected}
                    onClick={() => onAdd(rivet.id)}
                  >
                    {rivet.name_ts}
                    {gate && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 text-[9px] uppercase tracking-[0.12em]",
                          selected
                            ? "bg-primary-foreground/20"
                            : "bg-primary/20",
                        )}
                      >
                        gate
                      </span>
                    )}
                  </button>
                </RivetTooltip>
                );
              })}
            </div>
          </Step>
          <Step n={2} title="Order and knobs">
            {stack.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Pick a preset or add a rivet.
              </p>
            ) : (
              <ForgeList
                stack={stack}
                rivets={rivets}
                onMove={onMove}
                onRemove={onRemove}
                onParam={onParam}
                onReorder={onReorder}
              />
            )}
          </Step>
          {showCode && (
            <section className="px-5 py-5">
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Code language">
                {FORGE_LANGS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={lang === item.id}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11px]",
                      lang === item.id
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
                    )}
                    onClick={() => setLang(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <CopyToClipboard
                className="mt-3"
                text={code}
                label="Copy code output"
              >
                <SyntaxCode code={code} />
              </CopyToClipboard>
            </section>
          )}
        </ScrollArea>
      </aside>
    </div>
  );
}
