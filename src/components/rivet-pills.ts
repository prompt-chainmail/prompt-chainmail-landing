export function isTrustGate(id: string): boolean {
  return id === "confidence_filter" || id === "confidenceFilter";
}

export const rivetPillClass =
  "inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs text-primary hover:border-primary hover:bg-primary/20";

export const gatePillClass =
  "inline-flex items-center gap-1.5 rounded-full border border-primary bg-primary px-3 py-1 text-xs font-medium text-primary-foreground shadow-[0_0_18px_#ff703655] hover:bg-primary/90";
