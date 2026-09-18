import { decodeBase64Url, encodeBase64Url } from "@/lib/base64url";
import {
  CHAINMAIL_PRESET_IDS,
  type ChainmailPresetId,
} from "./chainmail-presets";
import { makeLink, stackFromPreset, type ForgeLink } from "./forge-stack";

export const SHARE_INPUT_PARAM = "input";
export const SHARE_FORGE_PARAM = "forge";

export type SharedForgeLink = {
  rivet_id: string;
  params: Record<string, number>;
};

export function readSharedInput(params: URLSearchParams): string | null {
  const raw = params.get(SHARE_INPUT_PARAM);
  if (raw == null || raw === "") {
    return null;
  }
  return decodeBase64Url(raw);
}

export function shareResultsHref(
  params: URLSearchParams,
  originAndPath: string,
): string {
  const query = params.toString();
  return query ? `${originAndPath}?${query}` : originAndPath;
}

export function writeSharedInput(
  params: URLSearchParams,
  text: string,
): URLSearchParams {
  const next = new URLSearchParams(params);
  if (text === "") {
    next.delete(SHARE_INPUT_PARAM);
  } else {
    next.set(SHARE_INPUT_PARAM, encodeBase64Url(text));
  }
  return next;
}

export function serializeForgeStack(
  stack: { rivet_id: string; params: Record<string, number> }[],
): SharedForgeLink[] {
  return stack.map((link) => ({
    rivet_id: link.rivet_id,
    params: sortedParams(link.params),
  }));
}

export function stacksMatch(
  left: { rivet_id: string; params: Record<string, number> }[],
  right: { rivet_id: string; params: Record<string, number> }[],
): boolean {
  return JSON.stringify(serializeForgeStack(left)) === JSON.stringify(serializeForgeStack(right));
}

export function matchingPresetId(
  stack: { rivet_id: string; params: Record<string, number> }[],
): ChainmailPresetId | null {
  for (const id of CHAINMAIL_PRESET_IDS) {
    if (stacksMatch(stack, stackFromPreset(id))) {
      return id;
    }
  }
  return null;
}

export function encodeForgeStack(
  stack: { rivet_id: string; params: Record<string, number> }[],
): string {
  return encodeBase64Url(JSON.stringify(serializeForgeStack(stack)));
}

export function decodeForgeStack(raw: string): SharedForgeLink[] | null {
  const text = decodeBase64Url(raw);
  if (text == null) {
    return null;
  }
  try {
    const data = JSON.parse(text) as unknown;
    if (!Array.isArray(data)) {
      return null;
    }
    const links: SharedForgeLink[] = [];
    for (const item of data) {
      const parsed = parseSharedLink(item);
      if (!parsed) {
        return null;
      }
      links.push(parsed);
    }
    return links;
  } catch {
    return null;
  }
}

export function readSharedStack(params: URLSearchParams): ForgeLink[] | null {
  const raw = params.get(SHARE_FORGE_PARAM);
  if (raw == null || raw === "") {
    return null;
  }
  const links = decodeForgeStack(raw);
  if (!links) {
    return null;
  }
  return links.map((link) => makeLink(link.rivet_id, link.params));
}

export function stackFromSearch(params: URLSearchParams): ForgeLink[] {
  const shared = readSharedStack(params);
  if (shared !== null) {
    return shared;
  }
  const preset = params.get("chainmail");
  if (preset === "basic" || preset === "advanced" || preset === "strict") {
    return stackFromPreset(preset);
  }
  return [];
}

export function writeSharedForge(
  params: URLSearchParams,
  stack: { rivet_id: string; params: Record<string, number> }[],
): URLSearchParams {
  const next = new URLSearchParams(params);
  if (stack.length === 0) {
    next.delete(SHARE_FORGE_PARAM);
    next.delete("chainmail");
    return next;
  }
  const preset = matchingPresetId(stack);
  if (preset) {
    next.set("chainmail", preset);
    next.delete(SHARE_FORGE_PARAM);
    return next;
  }
  next.delete("chainmail");
  next.set(SHARE_FORGE_PARAM, encodeForgeStack(stack));
  return next;
}

function sortedParams(params: Record<string, number>): Record<string, number> {
  const sorted: Record<string, number> = {};
  for (const key of Object.keys(params).sort()) {
    const value = params[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      sorted[key] = value;
    }
  }
  return sorted;
}

function parseSharedLink(value: unknown): SharedForgeLink | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as { rivet_id?: unknown; params?: unknown };
  if (typeof record.rivet_id !== "string" || record.rivet_id.startsWith("chainmails_")) {
    return null;
  }
  if (record.params == null) {
    return { rivet_id: record.rivet_id, params: {} };
  }
  if (typeof record.params !== "object" || Array.isArray(record.params)) {
    return null;
  }
  const params = sortedParams(record.params as Record<string, number>);
  if (Object.keys(params).length !== Object.keys(record.params).length) {
    return null;
  }
  return { rivet_id: record.rivet_id, params };
}
