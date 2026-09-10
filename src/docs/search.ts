import type { RivetEntry } from "../docs/catalog.types";

export function filterRivets(rivets: RivetEntry[], query: string): RivetEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return rivets;
  }
  return rivets.filter((rivet) => {
    const hay = [rivet.id, rivet.summary, rivet.name_ts, rivet.flags.join(" ")]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}
