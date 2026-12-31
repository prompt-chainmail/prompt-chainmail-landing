import { createContext, useContext } from "react";
import type { RivetEntry } from "@/docs/catalog.types";
import type { EvaluatorStatus } from "./evaluator-state";
import type { ProtectResult } from "./protect-result";

export type EvaluatorValue = {
  status: EvaluatorStatus;
  error: string | null;
  retry: () => void;
  needsClassifier: (id: string) => boolean;
  runDisabled: (rivet: RivetEntry, paramsValid: boolean) => boolean;
  runChainDisabled: (forged: boolean, hasInput?: boolean) => boolean;
  runLabel: string;
  protectLabel: string;
  protectPending: boolean;
  run: (
    rivet: RivetEntry,
    input: string,
    params: Record<string, unknown>,
  ) => Promise<ProtectResult>;
  runChain: (
    chain: { rivet_id: string; params: Record<string, unknown> }[],
    input: string,
  ) => Promise<ProtectResult>;
};

export const EvaluatorContext = createContext<EvaluatorValue | null>(null);

export function usePlaygroundEvaluator() {
  const ctx = useContext(EvaluatorContext);
  if (!ctx) {
    throw new Error("usePlaygroundEvaluator outside provider");
  }
  return ctx;
}