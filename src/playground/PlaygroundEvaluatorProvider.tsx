import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { RivetEntry } from "@/docs/catalog.types";
import {
  CLASSIFIER_RIVET_IDS,
  protectLabel,
  runDisabled,
  runLabel,
  type EvaluatorStatus,
} from "./evaluator-state";
import type { ProtectJson, ProtectResult } from "./protect-result";

type EvaluatorValue = {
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

const EvaluatorContext = createContext<EvaluatorValue | null>(null);

type WorkerIn =
  | { type: "ready" }
  | { type: "warming" }
  | { type: "error"; message: string }
  | {
      type: "result";
      seq: number;
      json?: ProtectJson;
      blocked?: boolean;
      error?: string;
    };

export function PlaygroundEvaluatorProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [status, setStatus] = useState<EvaluatorStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [protectPending, setProtectPending] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const seqRef = useRef(0);
  const pending = useRef(
    new Map<
      number,
      { resolve: (value: ProtectResult) => void; reject: (err: Error) => void }
    >(),
  );
  const queryClient = useQueryClient();

  useEffect(() => {
    setStatus("downloading");
    const worker = new Worker(new URL("./protect.worker.ts", import.meta.url), {
      type: "module",
    });
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<WorkerIn>) => {
      const msg = event.data;
      if (msg.type === "warming") {
        setStatus("warming");
      }
      if (msg.type === "ready") {
        setStatus("ready");
        setError(null);
      }
      if (msg.type === "error") {
        setStatus("error");
        setError(msg.message);
      }
      if (msg.type === "result") {
        const waiter = pending.current.get(msg.seq);
        if (!waiter) {
          return;
        }
        pending.current.delete(msg.seq);
        if (msg.error && !msg.json) {
          waiter.reject(new Error(msg.error));
          return;
        }
        if (!msg.json) {
          waiter.reject(new Error("Empty protect result"));
          return;
        }
        waiter.resolve({
          json: msg.json,
          blocked: Boolean(msg.blocked ?? msg.json.context.blocked),
          error: msg.error,
        });
      }
    };
    worker.onerror = (event) => {
      setStatus("error");
      setError(event.message);
    };
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  useQuery({
    queryKey: ["playground-evaluator", status],
    queryFn: async () => status,
    staleTime: Infinity,
  });

  const value = useMemo<EvaluatorValue>(
    () => ({
      status,
      error,
      retry: () => {
        queryClient.invalidateQueries({ queryKey: ["playground-evaluator"] });
        window.location.reload();
      },
      needsClassifier: (id) => CLASSIFIER_RIVET_IDS.has(id),
      runDisabled: (rivet, paramsValid) =>
        runDisabled({
          live: rivet.live,
          status,
          paramsValid,
          protectPending,
        }),
      runLabel: runLabel(status, protectPending),
      protectLabel: protectLabel(status, protectPending),
      runChainDisabled: (forged, hasInput = true) =>
        runDisabled({
          live: forged,
          status,
          paramsValid: true,
          protectPending,
          hasInput,
        }),
      protectPending,
      run: async (rivet, input, params) => {
        const key = ["protect", rivet.id, input, params] as const;
        const cached = queryClient.getQueryData<ProtectResult>(key);
        if (cached) {
          return { ...cached, fromCache: true };
        }
        setProtectPending(true);
        try {
          const result = await queryClient.fetchQuery({
            queryKey: key,
            staleTime: Infinity,
            queryFn: () =>
              new Promise<ProtectResult>((resolve, reject) => {
                const seq = ++seqRef.current;
                pending.current.set(seq, { resolve, reject });
                workerRef.current?.postMessage({
                  type: "protect",
                  seq,
                  rivet_id: rivet.id,
                  input,
                  params,
                });
              }),
          });
          return result;
        } finally {
          setProtectPending(false);
        }
      },
      runChain: async (chain, input) => {
        const key = ["protect", "chain", chain, input] as const;
        const cached = queryClient.getQueryData<ProtectResult>(key);
        if (cached) {
          return { ...cached, fromCache: true };
        }
        setProtectPending(true);
        try {
          return await queryClient.fetchQuery({
            queryKey: key,
            staleTime: Infinity,
            queryFn: () =>
              new Promise<ProtectResult>((resolve, reject) => {
                const seq = ++seqRef.current;
                pending.current.set(seq, { resolve, reject });
                workerRef.current?.postMessage({
                  type: "protect",
                  seq,
                  chain,
                  input,
                  params: {},
                });
              }),
          });
        } finally {
          setProtectPending(false);
        }
      },
    }),
    [error, protectPending, queryClient, status],
  );

  return (
    <EvaluatorContext.Provider value={value}>
      {children}
    </EvaluatorContext.Provider>
  );
}

export function usePlaygroundEvaluator() {
  const ctx = useContext(EvaluatorContext);
  if (!ctx) {
    throw new Error("usePlaygroundEvaluator outside provider");
  }
  return ctx;
}
