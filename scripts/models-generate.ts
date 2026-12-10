import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://api.github.com/repos/prompt-chainmail/prompt-chainmail-models";
const OUT = join(
  fileURLToPath(new URL(".", import.meta.url)),
  "../src/data/model-releases.json",
);

function token(): string | undefined {
  if (process.env.GITHUB_TOKEN) {
    return process.env.GITHUB_TOKEN;
  }
  try {
    return execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim();
  } catch {
    return undefined;
  }
}

const auth = token();
const headers: Record<string, string> = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
};
if (auth) {
  headers.Authorization = `Bearer ${auth}`;
}

type GhContent = { name: string; size: number; type: string };

async function apiJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${path} -> ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as T;
}

async function rawFile(release: string, file: string): Promise<unknown> {
  const res = await fetch(
    `https://raw.githubusercontent.com/prompt-chainmail/prompt-chainmail-models/main/models/${release}/${file}`,
    { headers: auth ? { Authorization: `Bearer ${auth}` } : {} },
  );
  if (!res.ok) {
    throw new Error(`raw ${release}/${file} -> ${res.status}`);
  }
  return await res.json();
}

type ReleaseFile = { name: string; size: number };

type ReleaseData = {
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
  metrics: {
    attack_f1: number;
    attack_precision: number;
    attack_recall: number;
    benign_false_positive_rate: number;
    macro_f1: number;
    macro_recall: number;
  };
  per_language: Record<string, { recall: number }>;
  files: ReleaseFile[];
};

async function fetchRelease(version: string): Promise<ReleaseData> {
  const [manifest, modelVersion, files] = await Promise.all([
    rawFile(version, "manifest.json") as Promise<Record<string, unknown>>,
    rawFile(version, "model_version.json") as Promise<Record<string, unknown>>,
    apiJson<GhContent[]>(`/contents/models/${version}`),
  ]);
  const metrics = manifest.metrics as ReleaseData["metrics"];
  return {
    version,
    model_version: String(modelVersion.model_version ?? version),
    artifact_version: String(manifest.artifact_version ?? ""),
    corpus_revision: String(manifest.corpus_revision ?? ""),
    model_filename: String(modelVersion.model_filename ?? "classifier.onnx"),
    model_sha256: String(modelVersion.model_sha256 ?? manifest.model_sha256 ?? ""),
    model_size_bytes: Number(modelVersion.model_size ?? manifest.model_size_bytes ?? 0),
    quantization_format: String(
      (manifest.quantization as Record<string, unknown> | undefined)?.format ??
        modelVersion.quantization_format ??
        "",
    ),
    quantization_method: String(
      (manifest.quantization as Record<string, unknown> | undefined)?.method ?? "",
    ),
    normalization_version: String(manifest.normalization_version ?? ""),
    window_size_bytes: Number(manifest.window_size_bytes ?? 0),
    window_stride_bytes: Number(manifest.window_stride_bytes ?? 0),
    attack_threshold: Number(manifest.attack_threshold ?? 0.95),
    release_quality: Boolean(manifest.release_quality),
    gate_failures: Array.isArray(manifest.gate_failures)
      ? (manifest.gate_failures as string[])
      : [],
    labels: Array.isArray(manifest.labels) ? (manifest.labels as string[]) : [],
    thresholds: (manifest.thresholds ?? {}) as Record<string, number>,
    metrics: {
      attack_f1: metrics.attack_f1,
      attack_precision: metrics.attack_precision,
      attack_recall: metrics.attack_recall,
      benign_false_positive_rate: metrics.benign_false_positive_rate,
      macro_f1: metrics.macro_f1,
      macro_recall: metrics.macro_recall,
    },
    per_language: (metrics.per_language ?? {}) as Record<string, { recall: number }>,
    files: files
      .filter((file) => file.type === "file")
      .map((file) => ({ name: file.name, size: file.size })),
  };
}

async function main() {
  const entries = await apiJson<GhContent[]>("/contents/models");
  const versions = entries
    .filter((entry) => entry.type === "dir")
    .map((entry) => entry.name)
    .sort()
    .reverse();
  const releases: ReleaseData[] = [];
  for (const version of versions) {
    releases.push(await fetchRelease(version));
  }
  const payload = {
    generated_at: new Date().toISOString(),
    repo: "https://github.com/prompt-chainmail/prompt-chainmail-models",
    releases,
  };
  await writeFile(OUT, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(
    `Wrote ${releases.length} releases to src/data/model-releases.json`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});