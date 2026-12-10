import { useEffect, useState } from "react";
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
  const chronological = [...releases].reverse();
  const domain = metricDomain(metric);
  const format = METRIC_FORMATS[metric];
  const height = (value: number) =>
    Math.max(3, Math.min(100, ((value - domain.min) / (domain.max - domain.min)) * 100));
  return (
    <GlassPanel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Release performance</h2>
        <div
          role="tablist"
          aria-label="Metric"
          className="inline-flex rounded-full border border-border bg-muted/60 p-1"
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
      <div className="relative mt-8 h-44">
        {domain.ticks.map((tick) => (
          <div
            key={tick}
            className="absolute inset-x-0 flex items-center gap-2"
            style={{ bottom: `${((tick - domain.min) / (domain.max - domain.min)) * 100}%` }}
          >
            <span className="w-9 shrink-0 text-right font-mono text-[10px] text-muted-foreground">
              {tickLabel(tick, metric)}
            </span>
            <div className="h-px flex-1 bg-border/60" />
          </div>
        ))}
        <div className="absolute inset-y-0 left-11 right-0 flex items-end gap-2">
          {chronological.map((release) => (
            <div
              key={release.version}
              className="group flex h-full flex-1 flex-col items-center justify-end"
            >
              <span className="mb-1 font-mono text-[10px] text-muted-foreground transition-colors group-hover:text-foreground">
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
      <div className="ml-11 mt-2 flex gap-2">
        {chronological.map((release) => (
          <span
            key={release.version}
            className="flex-1 text-center font-mono text-[9px] text-muted-foreground"
          >
            {release.version}
          </span>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        {metric === "benign_false_positive_rate"
          ? "Lower is better."
          : "Higher is better."}{" "}
        Axis spans {tickLabel(domain.min, metric)} – {tickLabel(domain.max, metric)} for{" "}
        {PERFORMANCE_METRICS.length} releases.
      </p>
    </GlassPanel>
  );
}

function LanguageRecall() {
  const codes = languageCodes(latestRelease);
  const previous = previousRelease;
  return (
    <GlassPanel>
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold tracking-tight">Recall by language</h2>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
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
      </div>
      <div className="mt-5 space-y-3">
        {codes.map((code) => {
          const recall = latestRelease.per_language[code]?.recall ?? 0;
          const prevRecall = previous?.per_language[code]?.recall;
          return (
            <div key={code} className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-3">
              <span className="truncate text-sm text-muted-foreground">{languageLabel(code)}</span>
              <div className="space-y-1">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${recall * 100}%` }} />
                </div>
                {prevRecall !== undefined ? (
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-muted-foreground/40"
                      style={{ width: `${prevRecall * 100}%` }}
                    />
                  </div>
                ) : null}
              </div>
              <span className="text-right font-mono text-xs">
                {(recall * 100).toFixed(1)}%
              </span>
            </div>
          );
        })}
      </div>
      {previous ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Two bars per language: {latestRelease.version} (top) vs {previous.version} (bottom).
        </p>
      ) : null}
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

function HistoryTable() {
  return (
    <GlassPanel className="overflow-x-auto p-0">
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
                {release.release_quality ? (
                  <span className="text-xs text-emerald-500">gates passed</span>
                ) : (
                  <span className="text-xs text-amber-500">
                    {release.gate_failures.length} gate{release.gate_failures.length === 1 ? "" : "s"} failed
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </GlassPanel>
  );
}

function ReleaseFiles() {
  return (
    <GlassPanel>
      <h2 className="text-lg font-semibold tracking-tight">Files in {latestRelease.version}</h2>
      <ul className="mt-4 divide-y divide-border/60">
        {latestRelease.files.map((file) => (
          <li key={file.name} className="flex items-center justify-between gap-4 py-2.5">
            <span className="font-mono text-sm">{file.name}</span>
            <span className="font-mono text-xs text-muted-foreground">{formatBytes(file.size)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        Verify any download against SHA256SUMS before use.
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
          The classifier behind the PromptChainmail guards that employ it. Every release ships a
          signed manifest with full evaluation metrics, per-label thresholds, and normalization vectors.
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
            <dd className="mt-1 font-mono text-xs">{latest.artifact_version}</dd>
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

      <section className="relative mx-auto max-w-6xl px-4 pb-16">
        <div className="grid gap-4 lg:grid-cols-2">
          <PerformancePanel />
          <LanguageRecall />
        </div>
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