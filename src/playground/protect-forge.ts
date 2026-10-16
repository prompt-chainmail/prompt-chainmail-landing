import {
  Chainmails,
  PromptChainmail,
  Rivets,
  confidenceFilter,
  type ChainmailRivet,
} from "@prompt-chainmail/prompt-chainmail";
import { rivetFactoryName } from "@/docs/catalog-id";

function positional(
  names: string[],
  params: Record<string, unknown>,
): unknown[] {
  return names
    .map((name) => params[name])
    .filter((value) => value !== undefined);
}

export function forgeLink(rivet_id: string, params: Record<string, unknown>) {
  const name = rivetFactoryName(rivet_id) as keyof typeof Rivets;
  const factory = Rivets[name];
  if (typeof factory !== "function") {
    throw new Error(`Unknown rivet ${rivet_id}`);
  }
  const args = positional(
    ["max_length", "min_threshold", "max_threshold", "max_requests", "window_ms"],
    params,
  );
  return (factory as (...a: unknown[]) => ChainmailRivet)(...args);
}

export function forgeChain(
  links: { rivet_id: string; params: Record<string, unknown> }[],
) {
  if (links.length === 0) {
    throw new Error("Forge at least one rivet");
  }
  let chainmail = new PromptChainmail();
  for (const link of links) {
    chainmail = chainmail.forge(forgeLink(link.rivet_id, link.params));
  }
  return chainmail;
}

export function forge(rivet_id: string, params: Record<string, unknown>) {
  if (rivet_id === "chainmails_basic") {
    return Chainmails.basic(
      Number(params.max_length ?? 8000),
      Number(params.confidence_filter ?? 0.6),
    );
  }
  if (rivet_id === "chainmails_advanced") {
    return Chainmails.advanced(
      Number(params.max_length ?? 8000),
      Number(params.confidence_filter ?? 0.6),
    );
  }
  if (rivet_id === "chainmails_strict") {
    return Chainmails.strict(
      Number(params.max_length ?? 8000),
      Number(params.confidence_filter ?? 0.8),
    );
  }

  const name = rivetFactoryName(rivet_id) as keyof typeof Rivets;
  const factory = Rivets[name];
  if (typeof factory !== "function") {
    throw new Error(`Unknown rivet ${rivet_id}`);
  }

  const args = positional(
    ["max_length", "min_threshold", "max_threshold", "max_requests", "window_ms"],
    params,
  );
  let mail = new PromptChainmail().forge(
    (factory as (...a: unknown[]) => ChainmailRivet)(...args),
  );

  if (rivet_id !== "confidence_filter") {
    const gate =
      typeof params.confidence_filter === "number"
        ? params.confidence_filter
        : 0.6;
    mail = mail.forge(confidenceFilter(gate));
  }

  return mail;
}
