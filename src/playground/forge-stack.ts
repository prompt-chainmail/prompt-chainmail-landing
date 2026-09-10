import type { RivetEntry } from "@/docs/catalog.types";
import {
  CHAINMAIL_PRESETS,
  type ChainmailPresetId,
} from "./chainmail-presets";

export type ForgeLink = {
  key: string;
  rivet_id: string;
  params: Record<string, number>;
};

export const FORGE_PARAM_NAMES = [
  "max_length",
  "min_threshold",
  "max_threshold",
  "max_requests",
  "window_ms",
] as const;

const PARAMS_BY_RIVET: Record<string, readonly string[]> = {
  sanitize: ["max_length"],
  confidence_filter: ["min_threshold"],
  rate_limit: ["max_requests", "window_ms"],
};

const DEFAULTS: Record<string, number> = {
  max_length: 8000,
  min_threshold: 0.6,
  max_requests: 100,
  window_ms: 60_000,
};

export function isForgeableRivet(rivet: RivetEntry): boolean {
  return rivet.live && !rivet.id.startsWith("chainmails_");
}

export function isTrustGateId(id: string): boolean {
  return id === "confidence_filter" || id === "confidenceFilter";
}

export function sortForgeableRivets(rivets: RivetEntry[]): RivetEntry[] {
  return [...rivets].sort(
    (a, b) => Number(isTrustGateId(a.id)) - Number(isTrustGateId(b.id)),
  );
}

export function appendLink(stack: ForgeLink[], link: ForgeLink): ForgeLink[] {
  if (isTrustGateId(link.rivet_id)) {
    return [...stack, link];
  }
  const gate = stack.findIndex((item) => isTrustGateId(item.rivet_id));
  if (gate < 0) {
    return [...stack, link];
  }
  return [...stack.slice(0, gate), link, ...stack.slice(gate)];
}

export function paramNamesFor(rivet_id: string): readonly string[] {
  return PARAMS_BY_RIVET[rivet_id] ?? [];
}

export function defaultParamsFor(
  rivet_id: string,
  extras: Record<string, number> = {},
): Record<string, number> {
  const params: Record<string, number> = {};
  for (const name of paramNamesFor(rivet_id)) {
    if (extras[name] !== undefined) {
      params[name] = extras[name];
    } else if (DEFAULTS[name] !== undefined) {
      params[name] = DEFAULTS[name];
    }
  }
  return params;
}

export function makeLink(
  rivet_id: string,
  extras: Record<string, number> = {},
): ForgeLink {
  return {
    key: `${rivet_id}-${Math.random().toString(36).slice(2, 10)}`,
    rivet_id,
    params: defaultParamsFor(rivet_id, extras),
  };
}

export function stackFromPreset(id: ChainmailPresetId): ForgeLink[] {
  const preset = CHAINMAIL_PRESETS[id];
  const gate = preset.default_gate;
  return preset.order.map((rivet_id) => {
    if (rivet_id === "confidence_filter") {
      return makeLink(rivet_id, { min_threshold: gate });
    }
    if (rivet_id === "rate_limit" && id === "strict") {
      return makeLink(rivet_id, { max_requests: 50, window_ms: 60_000 });
    }
    return makeLink(rivet_id);
  });
}

export function moveLink(stack: ForgeLink[], key: string, delta: -1 | 1): ForgeLink[] {
  const index = stack.findIndex((link) => link.key === key);
  const next = index + delta;
  if (index < 0 || next < 0 || next >= stack.length) {
    return stack;
  }
  const copy = [...stack];
  const [item] = copy.splice(index, 1);
  copy.splice(next, 0, item);
  return copy;
}

export function reorderLinks(
  stack: ForgeLink[],
  fromKey: string,
  toKey: string,
): ForgeLink[] {
  const from = stack.findIndex((link) => link.key === fromKey);
  const to = stack.findIndex((link) => link.key === toKey);
  if (from < 0 || to < 0 || from === to) {
    return stack;
  }
  const copy = [...stack];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

export function filterGate(stack: ForgeLink[]): number | undefined {
  return stack.find((link) => link.rivet_id === "confidence_filter")?.params
    .min_threshold;
}

export function setFilterGate(stack: ForgeLink[], value: number): ForgeLink[] {
  return stack.map((link) =>
    link.rivet_id === "confidence_filter"
      ? { ...link, params: { ...link.params, min_threshold: value } }
      : link,
  );
}

export function setLinkParam(
  stack: ForgeLink[],
  key: string,
  name: string,
  value: number | undefined,
): ForgeLink[] {
  return stack.map((link) => {
    if (link.key !== key) {
      return link;
    }
    const params = { ...link.params };
    if (value === undefined) {
      delete params[name];
    } else {
      params[name] = value;
    }
    return { ...link, params };
  });
}

export const FORGE_LANGS = [
  { id: "ts", label: "TypeScript" },
  { id: "py", label: "Python" },
  { id: "rs", label: "Rust" },
] as const;

export type ForgeLang = (typeof FORGE_LANGS)[number]["id"];

export function nameTsFor(rivet_id: string, rivets: RivetEntry[]): string {
  return (
    rivets.find((rivet) => rivet.id === rivet_id)?.name_ts ??
    rivet_id.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())
  );
}

export function nameSnakeFor(rivet_id: string, rivets: RivetEntry[]): string {
  const named =
    rivets.find((rivet) => rivet.id === rivet_id)?.name_rs ?? rivet_id;
  return named === "rate_limit" ? "rate_limit_filter" : named;
}

function positionalArgs(
  rivet_id: string,
  params: Record<string, number>,
): number[] {
  return paramNamesFor(rivet_id)
    .map((name) => params[name])
    .filter((value): value is number => value !== undefined);
}

export function rivetCall(
  name_ts: string,
  rivet_id: string,
  params: Record<string, number>,
): string {
  return `Rivets.${name_ts}(${positionalArgs(rivet_id, params).join(", ")})`;
}

function rustArgs(rivet_id: string, params: Record<string, number>): string {
  if (rivet_id === "confidence_filter") {
    return `${params.min_threshold ?? 0.6}, None`;
  }
  if (rivet_id === "rate_limit") {
    return `Some(${params.max_requests ?? 100}), Some(${params.window_ms ?? 60_000}), None, None`;
  }
  if (rivet_id === "sanitize") {
    return params.max_length === undefined
      ? "None"
      : `Some(${params.max_length})`;
  }
  const args = positionalArgs(rivet_id, params);
  return args.map((value) => `Some(${value})`).join(", ");
}

function rivetCallFor(
  lang: ForgeLang,
  rivet_id: string,
  params: Record<string, number>,
  rivets: RivetEntry[],
): string {
  if (lang === "ts") {
    return rivetCall(nameTsFor(rivet_id, rivets), rivet_id, params);
  }
  const name = nameSnakeFor(rivet_id, rivets);
  if (lang === "py") {
    return `Rivets.${name}(${positionalArgs(rivet_id, params).join(", ")})`;
  }
  return `Rivets::${name}(${rustArgs(rivet_id, params)})`;
}

export function forgeSource(
  stack: ForgeLink[],
  rivets: RivetEntry[],
  lang: ForgeLang = "ts",
): string {
  if (stack.length === 0) {
    if (lang === "py") {
      return "PromptChainmail()";
    }
    if (lang === "rs") {
      return "PromptChainmail::new()";
    }
    return "new PromptChainmail()";
  }
  const calls = stack.map((link) =>
    rivetCallFor(lang, link.rivet_id, link.params, rivets),
  );
  if (lang === "py") {
    return `(\n    PromptChainmail()\n${calls.map((call) => `    .forge(${call})`).join("\n")}\n)`;
  }
  if (lang === "rs") {
    return `PromptChainmail::new()\n${calls.map((call) => `    .forge(${call})`).join("\n")};`;
  }
  return `new PromptChainmail()\n${calls.map((call) => `  .forge(${call})`).join("\n")};`;
}
