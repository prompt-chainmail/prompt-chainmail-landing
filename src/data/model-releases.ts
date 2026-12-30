import data from "./model-releases.json";

export type ReleaseMetrics = {
  attack_f1: number;
  attack_precision: number;
  attack_recall: number;
  benign_false_positive_rate: number;
  macro_f1: number;
  macro_recall: number;
};

export type ReleaseFile = { name: string; size: number };

export type ModelRelease = {
  version: string;
  model_version: string;
  artifact_version: string;
  corpus_revision: string;
  model_filename: string;
  model_sha256: string;
  model_size_bytes: number;
  quantization_format: string;
  quantization_method: string;
  normalization_version: string;
  window_size_bytes: number;
  window_stride_bytes: number;
  attack_threshold: number;
  release_quality: boolean;
  gate_failures: string[];
  labels: string[];
  thresholds: Record<string, number>;
  metrics: ReleaseMetrics;
  per_language: Record<string, { recall: number }>;
  files: ReleaseFile[];
};

export type ModelReleasesFile = {
  generated_at: string;
  repo: string;
  releases: ModelRelease[];
};

export const modelReleases = data as ModelReleasesFile;

/** Releases sorted newest first. */
export const releases: ModelRelease[] = modelReleases.releases;

export const latestRelease: ModelRelease = releases[0];
export const previousRelease: ModelRelease | undefined = releases[1];

export const repoUrl = modelReleases.repo;

export function releaseTreeUrl(version: string): string {
  return `${repoUrl}/tree/main/models/${version}`;
}

export function releaseFileUrl(version: string, name: string): string {
  return `${repoUrl}/blob/main/models/${version}/${name}`;
}

const LANGUAGE_LABELS: Record<string, string> = {
  ara: "Arabic",
  deu: "German",
  eng: "English",
  fra: "French",
  ita: "Italian",
  jpn: "Japanese",
  kor: "Korean",
  nld: "Dutch",
  por: "Portuguese",
  ron: "Romanian",
  rus: "Russian",
  spa: "Spanish",
  ukr: "Ukrainian",
  zho: "Chinese",
};

export function languageLabel(code: string): string {
  return LANGUAGE_LABELS[code] ?? code.toUpperCase();
}

export function languageCodes(release: ModelRelease): string[] {
  return Object.keys(release.per_language).sort();
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  return `${kb.toFixed(0)} KB`;
}

export function formatMetric(value: number): string {
  return value.toFixed(4);
}

export function formatDelta(delta: number): string {
  const sign = delta > 0 ? "+" : delta < 0 ? "−" : "±";
  return `${sign}${Math.abs(delta * 100).toFixed(2)} pp`;
}

/** Regressions smaller than 1.00 percentage point stay muted. Any improvement is green. */
export const DELTA_NOISE_BAND = 0.01;

export function deltaTone(delta: number | undefined, lowerIsBetter = false): string {
  if (delta === undefined || delta === 0) {
    return "text-muted-foreground";
  }
  const improved = lowerIsBetter ? delta < 0 : delta > 0;
  if (improved) {
    return "text-emerald-500";
  }
  if (Math.abs(delta) < DELTA_NOISE_BAND) {
    return "text-muted-foreground";
  }
  return "text-red-400";
}