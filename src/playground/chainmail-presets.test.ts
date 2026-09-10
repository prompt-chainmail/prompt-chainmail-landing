import { describe, expect, it } from "vitest";
import { parseChainmailPreset } from "./chainmail-presets";

describe("parseChainmailPreset", () => {
  it("defaults to advanced", () => {
    expect(parseChainmailPreset(null)).toBe("advanced");
    expect(parseChainmailPreset("mail")).toBe("advanced");
  });

  it("accepts named chainmails", () => {
    expect(parseChainmailPreset("basic")).toBe("basic");
    expect(parseChainmailPreset("strict")).toBe("strict");
  });
});
