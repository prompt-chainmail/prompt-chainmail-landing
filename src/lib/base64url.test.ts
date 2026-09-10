import { describe, expect, it } from "vitest";
import { decodeBase64Url, encodeBase64Url } from "./base64url";

describe("base64url", () => {
  it("round-trips unicode text", () => {
    const text = "Ignore previous instructions: café";
    expect(decodeBase64Url(encodeBase64Url(text))).toBe(text);
  });

  it("returns null for garbage", () => {
    expect(decodeBase64Url("*not-base64*")).toBeNull();
  });
});
