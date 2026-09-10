import { describe, expect, it } from "vitest";
import { isBlocked } from "./protect-result";

describe("blocked flag", () => {
  it("is null before a run", () => {
    expect(isBlocked(null)).toBeNull();
  });

  it("is true when the result is blocked", () => {
    expect(isBlocked({ blocked: true })).toBe(true);
    expect(isBlocked({ blocked: false })).toBe(false);
  });
});
