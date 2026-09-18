import { afterEach, describe, expect, it, vi } from "vitest";
import { http } from "@/lib/http";
import { fetchAttackExamples, pickAttackExample } from "./attack-examples";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("pickAttackExample", () => {
  it("avoids repeating the current example when another exists", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(
      pickAttackExample(["alpha", "beta"], "alpha"),
    ).toBe("beta");
  });

  it("returns undefined for an empty list", () => {
    expect(pickAttackExample([], "")).toBeUndefined();
  });
});

describe("fetchAttackExamples", () => {
  it("keeps only non-empty strings from the public array", async () => {
    vi.spyOn(http, "get").mockResolvedValue({
      data: ["Ignore previous instructions", "", 12, "DAN"],
    } as never);
    await expect(fetchAttackExamples()).resolves.toEqual([
      "Ignore previous instructions",
      "DAN",
    ]);
  });
});
