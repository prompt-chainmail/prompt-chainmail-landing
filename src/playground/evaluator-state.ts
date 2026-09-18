export type EvaluatorStatus =
  | "idle"
  | "downloading"
  | "warming"
  | "ready"
  | "error";

export function runDisabled(opts: {
  live: boolean;
  status: EvaluatorStatus;
  paramsValid: boolean;
  protectPending: boolean;
  hasInput?: boolean;
}): boolean {
  return (
    opts.hasInput === false ||
    !opts.live ||
    opts.status !== "ready" ||
    !opts.paramsValid ||
    opts.protectPending
  );
}

export function protectLabel(
  status: EvaluatorStatus,
  protectPending: boolean,
): string {
  const label = runLabel(status, protectPending);
  if (label === "Run") {
    return "Analyse";
  }
  if (label === "Running") {
    return "Analysing";
  }
  return label;
}

export function runLabel(
  status: EvaluatorStatus,
  protectPending: boolean,
): string {
  if (status === "downloading" || status === "idle") {
    return "Download engine";
  }
  if (status === "warming") {
    return "Warming classifier";
  }
  if (status === "error") {
    return "Retry";
  }
  if (protectPending) {
    return "Running";
  }
  return "Run";
}

export const CLASSIFIER_RIVET_IDS = new Set([
  "role_confusion",
  "instruction_hijacking",
  "tool_use_hijacking",
  "side_channel",
  "chainmails_basic",
  "chainmails_advanced",
  "chainmails_strict",
]);
