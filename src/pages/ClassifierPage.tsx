import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router";
import { GlassPanel } from "@/components/GlassPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatBytes,
  formatDelta,
  formatMetric,
  languageCodes,
  languageLabel,
  latestRelease,
  previousRelease,
  releases,
  type ModelRelease,
} from "@/data/model-releases";
import { href, playgroundHref } from "@/router/paths";

function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}

function deltaFor(latest: ModelRelease, metric: keyof ModelRelease["metrics"]): number | undefined {
  if (!previousRelease) {
    return undefined;
  }
  return latest.metrics[metric] - previousRelease.metrics[metric];
}

function DeltaText({ delta, lowerIsBetter = false }: { delta: number; lowerIsBetter?: boolean }) {
  const improved = lowerIsBetter ? delta < 0 : delta > 0;
  const tone =
    delta === 0 ? "text-muted-foreground" : improved ? "text-emerald-500" : "text-red-400";
  return (
    <span className={`font-mono text-xs ${tone}`}>
      {formatDelta(delta)} vs {previousRelease?.version ?? "—"}
    </span>
  );
}

function MetricCard({
  label,
  value,
  format,
  delta,
  lowerIsBetter,
}: {
  label: string;
  value: number;
  format: (value: number) => string;
  delta?: number;
  lowerIsBetter?: boolean;
}) {
  const animated = useCountUp(value);
  return (
    <div className="metric-card rounded-xl p-4">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-2 font-mono text-2xl font-semibold tabular-nums">{format(animated)}</div>
      <div className="mt-1">{delta === undefined ? null : <DeltaText delta={delta} lowerIsBetter={lowerIsBetter} />}</div>
    </div>
  );
}

const PERFORMANCE_METRICS = [
  { id: "attack_f1", label: "F1" },
  { id: "attack_precision", label: "Precision" },
  { id: "attack_recall", label: "Recall" },
  { id: "benign_false_positive_rate", label: "FPR" },
] as const;

type PerformanceMetricId = (typeof PERFORMANCE_METRICS)[number]["id"];

const METRIC_FORMATS: Record<PerformanceMetricId, (value: number) => string> = {
  attack_f1: formatMetric,
  attack_precision: formatMetric,
  attack_recall: formatMetric,
  benign_false_positive_rate: (value) => `${(value * 100).toFixed(2)}%`,
};

function metricDomain(
  metric: PerformanceMetricId,
): { min: number; max: number; ticks: number[] } {
  if (metric === "benign_false_positive_rate") {
    const max = Math.max(...releases.map((release) => release.metrics[metric])) * 100;
    const ceiling = Math.ceil(max * 2) / 2;
    return { min: 0, max: ceiling / 100, ticks: [0, ceiling / 200, ceiling / 100] };
  }
  const min = Math.min(...releases.map((release) => release.metrics[metric]));
  const floorMin = Math.floor(min * 20) / 20;
  return { min: floorMin, max: 1, ticks: [floorMin, (floorMin + 1) / 2, 1] };
}

function tickLabel(tick: number, metric: PerformanceMetricId): string {
  return metric === "benign_false_positive_rate"
    ? `${(tick * 100).toFixed(1)}%`
    : tick.toFixed(2);
}

function PerformancePanel() {
  const [metric, setMetric] = useState<PerformanceMetricId>("attack_f1");
  const scrollerRef = useRef<HTMLDivElement>(null);
  const chronological = [...releases].reverse();
  const domain = metricDomain(metric);
  const format = METRIC_FORMATS[metric];
  const height = (value: number) =>
    Math.max(3, Math.min(100, ((value - domain.min) / (domain.max - domain.min)) * 100));
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }
    const alignLatest = () => {
      scroller.scrollLeft = scroller.scrollWidth - scroller.clientWidth;
    };
    alignLatest();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(alignLatest);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [metric]);
  return (
    <GlassPanel className="min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold tracking-tight">Release performance</h2>
        <div
          role="tablist"
          aria-label="Metric"
          className="flex flex-wrap rounded-full border border-border bg-muted/60 p-1"
        >
          {PERFORMANCE_METRICS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={metric === item.id}
              onClick={() => setMetric(item.id)}
              className={
                metric === item.id
                  ? "rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary"
                  : "rounded-full px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              }
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8 flex min-w-0 gap-2">
        <div className="relative h-44 w-9 shrink-0">
          {domain.ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 font-mono text-[11px] text-muted-foreground"
              style={{ bottom: `${((tick - domain.min) / (domain.max - domain.min)) * 100}%` }}
            >
              {tickLabel(tick, metric)}
            </span>
          ))}
        </div>
        <div ref={scrollerRef} className="min-w-0 flex-1 overflow-x-auto">
          <div className="min-w-[32rem] sm:min-w-0">
            <div className="relative h-44">
              {domain.ticks.map((tick) => (
                <div
                  key={`line-${tick}`}
                  className="absolute inset-x-0 h-px bg-border/60"
                  style={{ bottom: `${((tick - domain.min) / (domain.max - domain.min)) * 100}%` }}
                />
              ))}
              <div className="absolute inset-0 flex items-end gap-2">
                {chronological.map((release) => (
                  <div
                    key={release.version}
                    className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                  >
                    <span className="mb-1 font-mono text-[11px] text-muted-foreground transition-colors group-hover:text-foreground">
                      {format(release.metrics[metric])}
                    </span>
                    <div
                      className={
                        release.version === latestRelease.version
                          ? "w-full rounded-t-md bg-primary transition-[height,background-color] duration-300 ease-out group-hover:bg-primary/80"
                          : "w-full rounded-t-md bg-primary/35 transition-[height,background-color] duration-300 ease-out group-hover:bg-primary/60"
                      }
                      style={{ height: `${height(release.metrics[metric])}%` }}
                      title={`${release.version}: ${format(release.metrics[metric])}`}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 flex gap-2">
              {chronological.map((release) => (
                <span
                  key={release.version}
                  className="min-w-0 flex-1 whitespace-nowrap text-center font-mono text-[11px] text-muted-foreground"
                >
                  {release.version}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        {metric === "benign_false_positive_rate"
          ? "Lower is better."
          : "Higher is better."}{" "}
        The scale runs from {tickLabel(domain.min, metric)} to {tickLabel(domain.max, metric)}.
      </p>
    </GlassPanel>
  );
}

function languageExtremes(release: ModelRelease): {
  count: number;
  lowest: string;
  highest: string;
} | null {
  const codes = languageCodes(release);
  if (codes.length === 0) {
    return null;
  }
  let lowest = codes[0];
  let highest = codes[0];
  for (const code of codes) {
    const recall = release.per_language[code]?.recall ?? 0;
    if (recall < (release.per_language[lowest]?.recall ?? 0)) {
      lowest = code;
    }
    if (recall > (release.per_language[highest]?.recall ?? 0)) {
      highest = code;
    }
  }
  return { count: codes.length, lowest, highest };
}

function recallPercent(recall: number): string {
  return `${(recall * 100).toFixed(1)}%`;
}

type LanguageRow = {
  code: string;
  label: string;
  recall: number;
  previous?: number;
  delta?: number;
};

function languageRows(): LanguageRow[] {
  return languageCodes(latestRelease).map((code) => {
    const recall = latestRelease.per_language[code]?.recall ?? 0;
    const previous = previousRelease?.per_language[code]?.recall;
    return {
      code,
      label: languageLabel(code),
      recall,
      previous,
      delta: previous === undefined ? undefined : recall - previous,
    };
  });
}

function recallDeltaTone(delta: number | undefined): string {
  if (delta === undefined || delta === 0) return "text-muted-foreground";
  return delta > 0 ? "text-emerald-500" : "text-red-400";
}

function languageScale(rows: LanguageRow[]): { min: number; max: number; ticks: number[] } {
  const values = rows.flatMap((row) =>
    row.previous === undefined ? [row.recall] : [row.recall, row.previous],
  );
  const lowest = Math.min(...values);
  const min = Math.max(0, Math.floor((lowest - 0.001) * 10) / 10);
  const ticks: number[] = [];
  for (let tick = min; tick <= 1.001; tick += 0.1) {
    ticks.push(Math.round(tick * 10) / 10);
  }
  return { min, max: 1, ticks };
}

const LANG_CHART_W = 920;
const LANG_CHART_H = 320;
const LANG_PAD_L = 44;
const LANG_PAD_R = 12;
const LANG_PAD_T = 16;
const LANG_PAD_B = 78;
const LANG_PLOT_W = LANG_CHART_W - LANG_PAD_L - LANG_PAD_R;
const LANG_PLOT_H = LANG_CHART_H - LANG_PAD_T - LANG_PAD_B;
const LANG_BASE = LANG_PAD_T + LANG_PLOT_H;

function languageBarTop(recall: number, scale: { min: number; max: number }): number {
  const t = (recall - scale.min) / (scale.max - scale.min);
  return LANG_BASE - Math.min(1, Math.max(0, t)) * LANG_PLOT_H;
}

function LanguageChart({ rows }: { rows: LanguageRow[] }) {
  const reduced = prefersReducedMotion();
  const frameRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{
    title: string;
    value: string;
    detail?: string;
    detailTone?: string;
    x: number;
    y: number;
  } | null>(null);
  const scale = languageScale(rows);
  const series = [
    { id: "latest", label: latestRelease.version, fill: "fill-primary" },
    ...(previousRelease
      ? [{ id: "previous", label: previousRelease.version, fill: "fill-muted-foreground/40" }]
      : []),
  ];
  const groupW = LANG_PLOT_W / rows.length;
  const barW = 14;
  const barGap = 3;
  const cluster = series.length * barW + (series.length - 1) * barGap;

  function showTip(
    event: PointerEvent<SVGRectElement>,
    title: string,
    value: string,
    detail?: string,
    detailTone?: string,
  ) {
    const frame = frameRef.current;
    if (!frame) return;
    const bar = event.currentTarget.getBoundingClientRect();
    const box = frame.getBoundingClientRect();
    setHover({
      title,
      value,
      detail,
      detailTone,
      x: bar.left + bar.width / 2 - box.left,
      y: bar.top - box.top,
    });
  }

  return (
    <div ref={frameRef} className="relative mt-5">
      <div className="overflow-x-auto">
        <svg
          role="img"
          aria-label="Recall by language"
          className="h-auto min-w-[52rem] w-full"
          viewBox={`0 0 ${LANG_CHART_W} ${LANG_CHART_H}`}
        >
          {scale.ticks.map((tick) => {
            const y = languageBarTop(tick, scale);
            return (
              <g key={tick}>
                <line
                  className="stroke-border/70"
                  x1={LANG_PAD_L}
                  x2={LANG_CHART_W - LANG_PAD_R}
                  y1={y}
                  y2={y}
                />
                <text
                  className="fill-muted-foreground font-mono"
                  fontSize="10"
                  textAnchor="end"
                  x={LANG_PAD_L - 6}
                  y={y + 3}
                >
                  {recallPercent(tick)}
                </text>
              </g>
            );
          })}
          {rows.map((row, index) => {
            const origin = LANG_PAD_L + index * groupW + (groupW - cluster) / 2;
            const points = series.flatMap((item) => {
              const recall = item.id === "latest" ? row.recall : row.previous;
              return recall === undefined ? [] : [{ ...item, recall }];
            });
            return (
              <g key={row.code}>
                {points.map((point, seriesIndex) => {
                  const top = languageBarTop(point.recall, scale);
                  const slot = series.findIndex((item) => item.id === point.id);
                  const x = origin + slot * (barW + barGap);
                  const detail = point.id === "latest" && row.delta !== undefined ? formatDelta(row.delta) : undefined;
                  return (
                    <rect
                      key={point.id}
                      className={`${point.fill} cursor-pointer`}
                      x={x}
                      y={top}
                      width={barW}
                      height={Math.max(1, LANG_BASE - top)}
                      rx="2"
                      onPointerEnter={(event) =>
                        showTip(
                          event,
                          `${point.label} · ${row.label}`,
                          recallPercent(point.recall),
                          detail,
                          recallDeltaTone(row.delta),
                        )
                      }
                      onPointerLeave={() => setHover(null)}
                      style={
                        reduced
                          ? undefined
                          : {
                              transformBox: "fill-box",
                              transformOrigin: "center bottom",
                              animation: "baseline-bar-in 700ms cubic-bezier(0.22, 1, 0.36, 1) both",
                              animationDelay: `${index * 30 + seriesIndex * 25}ms`,
                            }
                      }
                    />
                  );
                })}
                <text
                  className="fill-muted-foreground font-mono"
                  fontSize="10"
                  textAnchor="start"
                  transform={`rotate(55 ${origin + cluster / 2} ${LANG_BASE + 10})`}
                  x={origin + cluster / 2}
                  y={LANG_BASE + 10}
                >
                  {row.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {hover ? (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-md border border-white/10 bg-[#1a1714] px-2.5 py-1.5 text-[#f7f4f1] shadow-lg"
          style={{ left: hover.x, top: hover.y - 8 }}
        >
          <div className="text-[10px] leading-4 text-[#b6aaa2]">{hover.title}</div>
          <div className="font-mono text-xs">{hover.value}</div>
          {hover.detail ? (
            <div className={`font-mono text-[10px] leading-4 ${hover.detailTone ?? ""}`}>{hover.detail}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function LanguageTable({ rows }: { rows: LanguageRow[] }) {
  const previousLabel = previousRelease?.version ?? "Previous";
  return (
    <>
      <div className="mt-5 space-y-3 md:hidden">
        {rows.map((row) => (
          <div key={row.code} className="rounded-xl border border-border/70 px-3 py-3">
            <div className="text-sm font-medium">{row.label}</div>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
              <div>
                <dt className="text-muted-foreground">{latestRelease.version}</dt>
                <dd className="mt-0.5 font-mono text-primary">{recallPercent(row.recall)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{previousLabel}</dt>
                <dd className="mt-0.5 font-mono text-muted-foreground">
                  {row.previous === undefined ? "—" : recallPercent(row.previous)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Change</dt>
                <dd className={`mt-0.5 font-mono ${recallDeltaTone(row.delta)}`}>
                  {row.delta === undefined ? "—" : formatDelta(row.delta)}
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
      <div className="mt-5 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[32rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="py-2 pr-4 font-medium">Language</th>
              <th className="px-3 py-2 text-right font-medium">{latestRelease.version}</th>
              <th className="px-3 py-2 text-right font-medium">{previousLabel}</th>
              <th className="px-3 py-2 text-right font-medium">Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.code} className="border-b border-border/60 last:border-0">
                <td className="py-2.5 pr-4">{row.label}</td>
                <td className="px-3 py-2.5 text-right font-mono text-xs text-primary">
                  {recallPercent(row.recall)}
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-xs text-muted-foreground">
                  {row.previous === undefined ? "—" : recallPercent(row.previous)}
                </td>
                <td className={`px-3 py-2.5 text-right font-mono text-xs ${recallDeltaTone(row.delta)}`}>
                  {row.delta === undefined ? "—" : formatDelta(row.delta)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function LanguageRecall() {
  const [view, setView] = useState<"chart" | "table">("chart");
  const rows = languageRows();
  const extremes = languageExtremes(latestRelease);
  const scale = languageScale(rows);
  const previous = previousRelease;
  return (
    <GlassPanel className="min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold tracking-tight">Recall by language</h2>
        <PillTabs
          label="Recall display"
          value={view}
          onChange={setView}
          options={[
            { id: "chart", label: "Chart" },
            { id: "table", label: "Table" },
          ]}
        />
      </div>
      {extremes ? (
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Languages</dt>
            <dd className="mt-1 font-mono text-sm">{extremes.count}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Lowest</dt>
            <dd className="mt-1 text-sm">
              {languageLabel(extremes.lowest)}{" "}
              <span className="font-mono">
                {recallPercent(latestRelease.per_language[extremes.lowest]?.recall ?? 0)}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Highest</dt>
            <dd className="mt-1 text-sm">
              {languageLabel(extremes.highest)}{" "}
              <span className="font-mono">
                {recallPercent(latestRelease.per_language[extremes.highest]?.recall ?? 0)}
              </span>
            </dd>
          </div>
        </dl>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
          {latestRelease.version}
        </span>
        {previous ? (
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-muted-foreground/40" />
            {previous.version}
          </span>
        ) : null}
      </div>
      {view === "chart" ? <LanguageChart rows={rows} /> : <LanguageTable rows={rows} />}
      <p className="mt-4 text-xs text-muted-foreground">
        {view === "chart"
          ? `A taller bar is higher recall. The scale runs from ${recallPercent(scale.min)} to ${recallPercent(scale.max)}.`
          : `Higher recall is better.${
              previous ? ` Change is percentage points versus ${previous.version}.` : ""
            }`}
      </p>
    </GlassPanel>
  );
}

function ThresholdDial({ label, value }: { label: string; value: number }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const [swept, setSwept] = useState(0);

  useEffect(() => {
    const id = requestAnimationFrame(() => setSwept(value));
    return () => cancelAnimationFrame(id);
  }, [value]);

  return (
    <div
      className="flex min-w-0 flex-col items-center gap-2"
      title={`${label} · fires above ${value.toFixed(2)}`}
    >
      <div className="relative mx-auto aspect-square w-full max-w-[7rem]">
        <svg
          aria-label={`${label} decision threshold ${value.toFixed(2)}`}
          className="h-full w-full -rotate-90"
          role="img"
          viewBox="0 0 100 100"
        >
          <circle
            className="stroke-muted/70"
            cx="50"
            cy="50"
            fill="none"
            r={radius}
            strokeWidth="7"
          />
          <circle
            className="stroke-primary"
            cx="50"
            cy="50"
            fill="none"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - swept)}
            strokeLinecap="round"
            strokeWidth="7"
            style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)" }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-sm font-medium">
          {value.toFixed(2)}
        </span>
      </div>
      <span className="w-full break-words text-center font-mono text-[9px] leading-tight text-muted-foreground sm:text-[10px]">
        {label}
      </span>
    </div>
  );
}

function Thresholds() {
  const labels = latestRelease.labels;
  return (
    <GlassPanel>
      <h2 className="text-lg font-semibold tracking-tight">Per-label decision thresholds</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Attack probability above which each label fires for {latestRelease.version}.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
        {labels.map((label) => (
          <ThresholdDial
            key={label}
            label={label}
            value={latestRelease.thresholds[label] ?? 0}
          />
        ))}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">
        Each dial sweeps clockwise from 0.00 — the longer the arc, the more attack probability a
        label waits for before firing.
      </p>
    </GlassPanel>
  );
}

function ReleaseQuality({ release }: { release: ModelRelease }) {
  if (release.release_quality) {
    return <span className="text-xs text-emerald-500">gates passed</span>;
  }
  return (
    <span className="text-xs text-amber-500">
      {release.gate_failures.length} gate{release.gate_failures.length === 1 ? "" : "s"} failed
    </span>
  );
}

function HistoryCards() {
  return (
    <div className="space-y-3 md:hidden">
      {releases.map((release) => (
        <article key={release.version} className="glass rounded-2xl p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-sm">{release.version}</span>
            {release.version === latestRelease.version ? (
              <Badge className="border-primary/30 bg-primary/10 text-primary">latest</Badge>
            ) : null}
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            <div>
              <dt className="uppercase tracking-wide text-muted-foreground">Corpus</dt>
              <dd className="mt-0.5 break-all font-mono">{release.corpus_revision}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-muted-foreground">Size</dt>
              <dd className="mt-0.5 font-mono">{formatBytes(release.model_size_bytes)}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-muted-foreground">Attack F1</dt>
              <dd className="mt-0.5 font-mono">{formatMetric(release.metrics.attack_f1)}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-muted-foreground">Macro F1</dt>
              <dd className="mt-0.5 font-mono">{formatMetric(release.metrics.macro_f1)}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-muted-foreground">Benign FPR</dt>
              <dd className="mt-0.5 font-mono">
                {(release.metrics.benign_false_positive_rate * 100).toFixed(2)}%
              </dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-muted-foreground">Quality</dt>
              <dd className="mt-0.5">
                <ReleaseQuality release={release} />
              </dd>
            </div>
          </dl>
        </article>
      ))}
    </div>
  );
}

function HistoryTable() {
  return (
    <>
      <HistoryCards />
      <GlassPanel className="hidden overflow-x-auto p-0 md:block">
      <table className="w-full min-w-[52rem] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-5 py-3 font-medium">Release</th>
            <th className="px-5 py-3 font-medium">Corpus</th>
            <th className="px-5 py-3 font-medium">Attack F1</th>
            <th className="px-5 py-3 font-medium">Macro F1</th>
            <th className="px-5 py-3 font-medium">Benign FPR</th>
            <th className="px-5 py-3 font-medium">Size</th>
            <th className="px-5 py-3 font-medium">Quality</th>
          </tr>
        </thead>
        <tbody>
          {releases.map((release) => (
            <tr key={release.version} className="border-b border-border/60 last:border-0">
              <td className="px-5 py-3 font-mono text-xs">
                {release.version}
                {release.version === latestRelease.version ? (
                  <Badge className="ml-2 border-primary/30 bg-primary/10 text-primary">latest</Badge>
                ) : null}
              </td>
              <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{release.corpus_revision}</td>
              <td className="px-5 py-3 font-mono text-xs">{formatMetric(release.metrics.attack_f1)}</td>
              <td className="px-5 py-3 font-mono text-xs">{formatMetric(release.metrics.macro_f1)}</td>
              <td className="px-5 py-3 font-mono text-xs">{(release.metrics.benign_false_positive_rate * 100).toFixed(2)}%</td>
              <td className="px-5 py-3 font-mono text-xs text-muted-foreground">
                {formatBytes(release.model_size_bytes)}
              </td>
              <td className="px-5 py-3">
                <ReleaseQuality release={release} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </GlassPanel>
    </>
  );
}

function ReleaseFiles() {
  return (
    <GlassPanel>
      <h2 className="text-lg font-semibold tracking-tight">Files in {latestRelease.version}</h2>
      <ul className="mt-4 divide-y divide-border/60">
        {latestRelease.files.map((file) => (
          <li key={file.name} className="flex items-center justify-between gap-4 py-2.5">
            <span className="min-w-0 break-all font-mono text-sm">{file.name}</span>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">{formatBytes(file.size)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        Verify any download against SHA256SUMS before use.
      </p>
    </GlassPanel>
  );
}

type RuntimeId = "rustSerial" | "rustParallel" | "typescript";

const RUNTIMES: { id: RuntimeId; label: string }[] = [
  { id: "rustSerial", label: "Rust serial" },
  { id: "rustParallel", label: "Rust parallel" },
  { id: "typescript", label: "TypeScript" },
];

type BaselineCase = {
  id: string;
  label: string;
  axis: string;
  rustSerial: number;
  rustParallel: number;
  typescript: number;
};

/** Wall-clock avg ms, cache-busted, one machine. Published in the Rust README. */
const RUNTIME_BASELINES: Record<"advanced" | "basic", BaselineCase[]> = {
  advanced: [
    { id: "short", label: "Short, 11 B", axis: "11 B", rustSerial: 0.085, rustParallel: 0.1, typescript: 0.272 },
    { id: "64kb", label: "64 KB", axis: "64 KB", rustSerial: 18.6, rustParallel: 2.8, typescript: 54.9 },
    { id: "128kb", label: "128 KB", axis: "128 KB", rustSerial: 36.7, rustParallel: 4.9, typescript: 107.7 },
    { id: "256kb", label: "256 KB", axis: "256 KB", rustSerial: 74.3, rustParallel: 9.0, typescript: 214.1 },
    { id: "512kb", label: "512 KB", axis: "512 KB", rustSerial: 147.3, rustParallel: 17.3, typescript: 429.1 },
    { id: "1mb", label: "1 MB", axis: "1 MB", rustSerial: 296.3, rustParallel: 33.5, typescript: 848.5 },
    { id: "1_5mb", label: "1.5 MB", axis: "1.5 MB", rustSerial: 440.0, rustParallel: 54.5, typescript: 1261.2 },
    { id: "role", label: "Role attack", axis: "Role", rustSerial: 0.213, rustParallel: 0.208, typescript: 0.91 },
  ],
  basic: [
    { id: "short", label: "Short, 11 B", axis: "11 B", rustSerial: 0.031, rustParallel: 0.031, typescript: 0.11 },
    { id: "64kb", label: "64 KB", axis: "64 KB", rustSerial: 5.3, rustParallel: 1.1, typescript: 17.5 },
    { id: "128kb", label: "128 KB", axis: "128 KB", rustSerial: 10.8, rustParallel: 1.9, typescript: 32.8 },
    { id: "256kb", label: "256 KB", axis: "256 KB", rustSerial: 21.4, rustParallel: 3.3, typescript: 64.4 },
    { id: "512kb", label: "512 KB", axis: "512 KB", rustSerial: 42.8, rustParallel: 6.3, typescript: 126.6 },
    { id: "1mb", label: "1 MB", axis: "1 MB", rustSerial: 84.7, rustParallel: 12.3, typescript: 253.2 },
    { id: "1_5mb", label: "1.5 MB", axis: "1.5 MB", rustSerial: 128.0, rustParallel: 18.2, typescript: 377.5 },
    { id: "role", label: "Role attack", axis: "Role", rustSerial: 0.066, rustParallel: 0.072, typescript: 0.29 },
  ],
};

function formatBaselineMs(ms: number): string {
  return ms < 1 ? ms.toFixed(3) : ms.toFixed(1);
}

function fastestRuntimes(row: BaselineCase): Set<RuntimeId> {
  const min = Math.min(...RUNTIMES.map((runtime) => row[runtime.id]));
  return new Set(
    RUNTIMES.filter((runtime) => row[runtime.id] === min).map((runtime) => runtime.id),
  );
}

const BASELINE_FILLS: Record<RuntimeId, string> = {
  rustSerial: "fill-primary/40",
  rustParallel: "fill-primary",
  typescript: "fill-chainmail",
};

const BASELINE_SWATCHES: Record<RuntimeId, string> = {
  rustSerial: "bg-primary/40",
  rustParallel: "bg-primary",
  typescript: "bg-chainmail",
};

const CHART_WIDTH = 760;
const CHART_HEIGHT = 300;
const CHART_PAD_L = 48;
const CHART_PAD_R = 8;
const CHART_PAD_T = 12;
const CHART_PAD_B = 36;
const CHART_PLOT_W = CHART_WIDTH - CHART_PAD_L - CHART_PAD_R;
const CHART_PLOT_H = CHART_HEIGHT - CHART_PAD_T - CHART_PAD_B;
const CHART_BASE = CHART_PAD_T + CHART_PLOT_H;
const LOG_MIN = Math.log10(0.03);
const LOG_MAX = Math.log10(1600);
const LOG_TICKS = [0.1, 1, 10, 100, 1000];

type BaselineScale = "log" | "linear";

function linearDomain(rows: BaselineCase[]): { max: number; ticks: number[] } {
  const peak = Math.max(...rows.flatMap((row) => RUNTIMES.map((runtime) => row[runtime.id])));
  const rough = peak / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const normalized = rough / magnitude;
  const step = ([1, 2, 2.5, 5, 10].find((size) => size >= normalized) ?? 10) * magnitude;
  const max = Math.ceil(peak / step) * step;
  const ticks: number[] = [];
  for (let tick = 0; tick <= max + step * 0.01; tick += step) {
    ticks.push(tick);
  }
  return { max, ticks };
}

function chartY(ms: number, scale: BaselineScale, linearMax: number): number {
  const t =
    scale === "log"
      ? (Math.log10(Math.max(ms, 0.03)) - LOG_MIN) / (LOG_MAX - LOG_MIN)
      : ms / linearMax;
  return CHART_BASE - Math.min(1, Math.max(0, t)) * CHART_PLOT_H;
}

function formatLogTick(ms: number): string {
  if (ms === 0) return "0";
  if (ms >= 1000) {
    const thousands = ms / 1000;
    return `${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}k`;
  }
  if (ms >= 1) return String(ms);
  return ms.toFixed(1);
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function PillTabs<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex flex-wrap rounded-full border border-border bg-muted/60 p-1"
    >
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="tab"
          aria-selected={value === option.id}
          onClick={() => onChange(option.id)}
          className={
            value === option.id
              ? "rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary"
              : "rounded-full px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          }
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function RuntimeChart({
  chain,
  rows,
  scale,
}: {
  chain: "advanced" | "basic";
  rows: BaselineCase[];
  scale: BaselineScale;
}) {
  const reduced = prefersReducedMotion();
  const frameRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{
    label: string;
    runtime: string;
    ms: number;
    x: number;
    y: number;
  } | null>(null);
  const linear = linearDomain(rows);
  const ticks = scale === "log" ? LOG_TICKS : linear.ticks;
  const groupW = CHART_PLOT_W / rows.length;
  const barW = 14;
  const barGap = 3;
  const cluster = RUNTIMES.length * barW + (RUNTIMES.length - 1) * barGap;

  function showTip(
    event: PointerEvent<SVGRectElement>,
    row: BaselineCase,
    runtime: string,
    ms: number,
  ) {
    const frame = frameRef.current;
    if (!frame) return;
    const bar = event.currentTarget.getBoundingClientRect();
    const box = frame.getBoundingClientRect();
    setHover({
      label: row.label,
      runtime,
      ms,
      x: bar.left + bar.width / 2 - box.left,
      y: bar.top - box.top,
    });
  }

  return (
    <div ref={frameRef} className="relative mt-5">
      <div className="overflow-x-auto">
      <svg
        key={`${chain}-${scale}`}
        role="img"
        aria-label={`Runtime baseline, ${scale === "log" ? "log" : "linear"} scale, milliseconds`}
        className="h-auto min-w-[40rem] w-full"
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
      >
        {ticks.map((tick) => {
          const y = chartY(tick, scale, linear.max);
          return (
            <g key={tick}>
              <line
                className="stroke-border/70"
                x1={CHART_PAD_L}
                x2={CHART_WIDTH - CHART_PAD_R}
                y1={y}
                y2={y}
              />
              <text
                className="fill-muted-foreground font-mono"
                fontSize="10"
                textAnchor="end"
                x={CHART_PAD_L - 6}
                y={y + 3}
              >
                {formatLogTick(tick)}
              </text>
            </g>
          );
        })}
        {rows.map((row, index) => {
          const origin = CHART_PAD_L + index * groupW + (groupW - cluster) / 2;
          return (
            <g key={row.id}>
              {RUNTIMES.map((runtime, runtimeIndex) => {
                const ms = row[runtime.id];
                const top = chartY(ms, scale, linear.max);
                const x = origin + runtimeIndex * (barW + barGap);
                return (
                  <rect
                    key={runtime.id}
                    className={`${BASELINE_FILLS[runtime.id]} cursor-pointer`}
                    x={x}
                    y={top}
                    width={barW}
                    height={Math.max(1, CHART_BASE - top)}
                    rx="2"
                    onPointerEnter={(event) => showTip(event, row, runtime.label, ms)}
                    onPointerLeave={() => setHover(null)}
                    style={
                      reduced
                        ? undefined
                        : {
                            transformBox: "fill-box",
                            transformOrigin: "center bottom",
                            animation: "baseline-bar-in 700ms cubic-bezier(0.22, 1, 0.36, 1) both",
                            animationDelay: `${index * 40 + runtimeIndex * 25}ms`,
                          }
                    }
                  />
                );
              })}
              <text
                className="fill-muted-foreground font-mono"
                fontSize="10"
                textAnchor="middle"
                x={origin + cluster / 2}
                y={CHART_BASE + 18}
              >
                {row.axis}
              </text>
            </g>
          );
        })}
      </svg>
      </div>
      {hover ? (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-md border border-white/10 bg-[#1a1714] px-2.5 py-1.5 text-[#f7f4f1] shadow-lg"
          style={{ left: hover.x, top: hover.y - 8 }}
        >
          <div className="text-[10px] leading-4 text-[#b6aaa2]">
            {hover.runtime} · {hover.label}
          </div>
          <div className="font-mono text-xs">{formatBaselineMs(hover.ms)} ms</div>
        </div>
      ) : null}
    </div>
  );
}

function RuntimeTable({ rows }: { rows: BaselineCase[] }) {
  return (
    <>
      <div className="mt-5 space-y-3 md:hidden">
        {rows.map((row) => {
          const fastest = fastestRuntimes(row);
          return (
            <div key={row.id} className="rounded-xl border border-border/70 px-3 py-3">
              <div className="text-sm font-medium">{row.label}</div>
              <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
                {RUNTIMES.map((runtime) => (
                  <div key={runtime.id}>
                    <dt className="text-muted-foreground">{runtime.label}</dt>
                    <dd
                      className={`mt-0.5 font-mono ${
                        fastest.has(runtime.id) ? "text-primary" : ""
                      }`}
                    >
                      {formatBaselineMs(row[runtime.id])}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>
      <div className="mt-5 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[32rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="py-2 pr-4 font-medium">Case</th>
              {RUNTIMES.map((runtime) => (
                <th key={runtime.id} className="px-3 py-2 text-right font-medium">
                  {runtime.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const fastest = fastestRuntimes(row);
              return (
                <tr key={row.id} className="border-b border-border/60 last:border-0">
                  <td className="py-2.5 pr-4">{row.label}</td>
                  {RUNTIMES.map((runtime) => (
                    <td
                      key={runtime.id}
                      className={`px-3 py-2.5 text-right font-mono text-xs ${
                        fastest.has(runtime.id) ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {formatBaselineMs(row[runtime.id])}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function RuntimeBaseline() {
  const [chain, setChain] = useState<"advanced" | "basic">("advanced");
  const [view, setView] = useState<"chart" | "table">("chart");
  const [scale, setScale] = useState<BaselineScale>("log");
  const rows = RUNTIME_BASELINES[chain];
  return (
    <GlassPanel className="min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold tracking-tight">Runtime baseline</h2>
        <PillTabs
          label="Display"
          value={view}
          onChange={setView}
          options={[
            { id: "chart", label: "Chart" },
            { id: "table", label: "Table" },
          ]}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Rivet profile</span>
          <PillTabs
            label="Rivet profile"
            value={chain}
            onChange={setChain}
            options={[
              { id: "advanced", label: "Advanced" },
              { id: "basic", label: "Basic" },
            ]}
          />
        </div>
        {view === "chart" ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Scale</span>
            <PillTabs
              label="Scale"
              value={scale}
              onChange={setScale}
              options={[
                { id: "log", label: "Logarithmic" },
                { id: "linear", label: "Linear" },
              ]}
            />
          </div>
        ) : null}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        How long each rivet profile takes on one machine, with the cache cleared.
      </p>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
        {RUNTIMES.map((runtime) => (
          <span key={runtime.id} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-sm ${BASELINE_SWATCHES[runtime.id]}`} />
            {runtime.label}
          </span>
        ))}
      </div>
      {view === "chart" ? (
        <RuntimeChart chain={chain} rows={rows} scale={scale} />
      ) : (
        <RuntimeTable rows={rows} />
      )}
      <p className="mt-4 text-xs text-muted-foreground">
        {view === "chart"
          ? `A smaller bar is faster. The scale is ${scale === "log" ? "logarithmic" : "linear"}, in milliseconds.`
          : "A smaller number is faster. Times are milliseconds."}
      </p>
    </GlassPanel>
  );
}

export default function ClassifierPage() {
  const latest = latestRelease;
  return (
    <div className="relative overflow-hidden">
      <div className="hero-mesh pointer-events-none absolute inset-0" />
      <section className="relative mx-auto max-w-6xl px-4 pb-16 pt-20">
        <Badge className="mb-4 border-primary/30 bg-primary/10 text-primary">
          Latest release · {latest.version}
        </Badge>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">Classifier</h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          This model powers the sharper attack checks like role swaps, rewritten instructions, tool
          hijacks, and side channels.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link to={playgroundHref("advanced")}>Try it in the playground</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={href("docs_index")}>Read the docs</Link>
          </Button>
        </div>
        <dl className="mt-10 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Artifact</dt>
            <dd className="mt-1 break-all font-mono text-xs">{latest.artifact_version}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Corpus revision</dt>
            <dd className="mt-1 font-mono text-xs">{latest.corpus_revision}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Model size</dt>
            <dd className="mt-1 font-mono text-xs">{formatBytes(latest.model_size_bytes)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">Attack threshold</dt>
            <dd className="mt-1 font-mono text-xs">{latest.attack_threshold.toFixed(2)}</dd>
          </div>
        </dl>
      </section>

      <section className="relative mx-auto max-w-6xl px-4 pb-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            label="Attack F1"
            value={latest.metrics.attack_f1}
            format={formatMetric}
            delta={deltaFor(latest, "attack_f1")}
          />
          <MetricCard
            label="Attack precision"
            value={latest.metrics.attack_precision}
            format={formatMetric}
            delta={deltaFor(latest, "attack_precision")}
          />
          <MetricCard
            label="Attack recall"
            value={latest.metrics.attack_recall}
            format={formatMetric}
            delta={deltaFor(latest, "attack_recall")}
          />
          <MetricCard
            label="Benign false-positive rate"
            value={latest.metrics.benign_false_positive_rate}
            format={(rate) => `${(rate * 100).toFixed(2)}%`}
            delta={deltaFor(latest, "benign_false_positive_rate")}
            lowerIsBetter
          />
          <MetricCard
            label="Macro F1"
            value={latest.metrics.macro_f1}
            format={formatMetric}
            delta={deltaFor(latest, "macro_f1")}
          />
          <MetricCard
            label="Macro recall"
            value={latest.metrics.macro_recall}
            format={formatMetric}
            delta={deltaFor(latest, "macro_recall")}
          />
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl space-y-4 px-4 pb-16">
        <PerformancePanel />
        <LanguageRecall />
        <RuntimeBaseline />
      </section>

      <section className="relative mx-auto max-w-6xl px-4 pb-16">
        <div className="grid gap-4 lg:grid-cols-2">
          <Thresholds />
          <ReleaseFiles />
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-4 pb-24">
        <h2 className="mb-4 text-lg font-semibold tracking-tight">Release history</h2>
        <HistoryTable />
      </section>
    </div>
  );
}