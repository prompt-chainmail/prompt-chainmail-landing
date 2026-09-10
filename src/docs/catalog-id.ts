import { camelToSnake } from "../lib/utils";

export function rivetCatalogId(nameTs: string): string {
  if (nameTs === "rateLimitFilter") {
    return "rate_limit";
  }
  return camelToSnake(nameTs);
}

export function rivetFactoryName(rivet_id: string): string {
  if (rivet_id === "rate_limit") {
    return "rateLimitFilter";
  }
  return rivet_id.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}
