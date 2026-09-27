import { Chainmails } from "@prompt-chainmail/prompt-chainmail";
import { forge, forgeChain } from "./protect-forge";
import { warmClassifier } from "./warm-classifier";

type ProtectRequest = {
  type: "protect";
  seq: number;
  rivet_id?: string;
  chain?: { rivet_id: string; params: Record<string, unknown> }[];
  input: string;
  params: Record<string, unknown>;
};

self.postMessage({ type: "warming" });

try {
  await warmClassifier(Chainmails);
  self.postMessage({ type: "ready" });
} catch (error) {
  self.postMessage({
    type: "error",
    message: error instanceof Error ? error.message : String(error),
  });
}

self.onmessage = async (event: MessageEvent<ProtectRequest | { type: "init" }>) => {
  const data = event.data;
  if (data.type !== "protect") {
    return;
  }
  try {
    const mail = data.chain
      ? forgeChain(data.chain)
      : forge(data.rivet_id ?? "", data.params);
    const result = await mail.protect(data.input);
    const json = {
      success: result.success,
      context: {
        input: result.context.input,
        sanitized: result.context.sanitized,
        flags: [...result.context.flags],
        confidence: result.context.confidence,
        metadata: result.context.metadata,
        blocked: result.context.blocked,
        start_time: result.context.start_time,
        session_id: result.context.session_id,
      },
      error: result.error,
      processing_time: result.processing_time,
      memory_usage: result.memory_usage,
    };
    self.postMessage({
      type: "result",
      seq: data.seq,
      json,
      blocked: result.context.blocked,
      error: result.error,
    });
  } catch (error) {
    self.postMessage({
      type: "result",
      seq: data.seq,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
