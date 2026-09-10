import { http } from "@/lib/http";
import type { RivetCatalog } from "@/docs/catalog.types";

export async function fetchCatalog(): Promise<RivetCatalog> {
  const { data } = await http.get<RivetCatalog>("/docs/rivets.json");
  return data;
}
