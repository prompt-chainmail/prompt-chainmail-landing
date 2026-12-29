export function isTrustGate(id: string): boolean {
  return id === "confidence_filter" || id === "confidenceFilter";
}

export const rivetPillClass =
  "inline-flex select-none items-center gap-1.5 rounded-[6px] border border-primary/40 bg-primary/10 px-2.5 py-1 font-[family-name:var(--font-control)] text-xs text-primary hover:border-primary hover:bg-primary/20";

export const rivetPillSelectedClass =
  "border-primary bg-primary/45 text-primary hover:border-primary hover:bg-primary/55";

export const gatePillClass =
  "inline-flex select-none items-center gap-1.5 rounded-[6px] border border-primary bg-primary px-2.5 py-1 font-[family-name:var(--font-control)] text-xs font-medium text-primary-foreground hover:bg-primary/90";

export const gatePillIdleClass =
  "border-primary/40 bg-primary/10 font-medium text-primary shadow-none hover:border-primary hover:bg-primary/20";
