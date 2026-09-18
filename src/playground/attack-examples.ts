import { http } from "@/lib/http";

export async function fetchAttackExamples(): Promise<string[]> {
  const { data } = await http.get<unknown>("/playground/examples.json");
  if (!Array.isArray(data)) {
    return [];
  }
  return data.filter(
    (item): item is string => typeof item === "string" && item.trim() !== "",
  );
}

export function pickAttackExample(
  examples: string[],
  current: string,
): string | undefined {
  if (examples.length === 0) {
    return undefined;
  }
  const pool = examples.filter((item) => item !== current);
  const choices = pool.length > 0 ? pool : examples;
  return choices[Math.floor(Math.random() * choices.length)];
}
