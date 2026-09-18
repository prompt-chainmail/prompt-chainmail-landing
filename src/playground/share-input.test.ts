import { describe, expect, it } from "vitest";
import { encodeBase64Url } from "@/lib/base64url";
import {
  readSharedInput,
  SHARE_FORGE_PARAM,
  SHARE_INPUT_PARAM,
  decodeForgeStack,
  encodeForgeStack,
  shareResultsHref,
  stackFromSearch,
  writeSharedForge,
  writeSharedInput,
} from "./share-input";
import { stackFromPreset } from "./forge-stack";

describe("share-input", () => {
  it("writes and reads the input query param", () => {
    const params = writeSharedInput(new URLSearchParams("chainmail=basic"), "hello");
    expect(params.get("chainmail")).toBe("basic");
    expect(params.get(SHARE_INPUT_PARAM)).toBe(encodeBase64Url("hello"));
    expect(readSharedInput(params)).toBe("hello");
  });

  it("drops the param when the input is empty", () => {
    const params = writeSharedInput(
      new URLSearchParams(`${SHARE_INPUT_PARAM}=abc`),
      "",
    );
    expect(params.has(SHARE_INPUT_PARAM)).toBe(false);
    expect(readSharedInput(params)).toBeNull();
  });

  it("builds a shareable results href from the current query", () => {
    expect(shareResultsHref(new URLSearchParams(), "https://x.test/playground")).toBe(
      "https://x.test/playground",
    );
    expect(
      shareResultsHref(
        new URLSearchParams("chainmail=basic"),
        "https://x.test/playground",
      ),
    ).toBe("https://x.test/playground?chainmail=basic");
  });
});

describe("shared forge snapshot", () => {
  it("round-trips custom rivets and knobs", () => {
    const stack = [
      { rivet_id: "sanitize", params: { max_length: 4000 } },
      { rivet_id: "confidence_filter", params: { min_threshold: 0.4 } },
    ];
    expect(decodeForgeStack(encodeForgeStack(stack))).toEqual(stack);
  });

  it("rejects invalid snapshots", () => {
    expect(decodeForgeStack("not-base64")).toBeNull();
    expect(decodeForgeStack(encodeBase64Url("{\"nope\":true}"))).toBeNull();
    expect(decodeForgeStack(encodeBase64Url("[{\"rivet_id\":\"chainmails_basic\"}]"))).toBeNull();
  });

  it("prefers a named preset when the stack still matches one", () => {
    const params = writeSharedForge(new URLSearchParams("input=abc"), stackFromPreset("basic"));
    expect(params.get("chainmail")).toBe("basic");
    expect(params.get(SHARE_FORGE_PARAM)).toBeNull();
  });

  it("writes a forge snapshot when the stack is custom", () => {
    const params = writeSharedForge(new URLSearchParams("chainmail=basic"), [
      { rivet_id: "sanitize", params: { max_length: 4000 } },
    ]);
    expect(params.get("chainmail")).toBeNull();
    expect(decodeForgeStack(params.get(SHARE_FORGE_PARAM) ?? "")).toEqual([
      { rivet_id: "sanitize", params: { max_length: 4000 } },
    ]);
  });

  it("hydrates custom stacks from the forge param before presets", () => {
    const forge = encodeForgeStack([
      { rivet_id: "sanitize", params: { max_length: 4000 } },
    ]);
    const stack = stackFromSearch(
      new URLSearchParams(`chainmail=basic&${SHARE_FORGE_PARAM}=${forge}`),
    );
    expect(stack.map((link) => ({ rivet_id: link.rivet_id, params: link.params }))).toEqual([
      { rivet_id: "sanitize", params: { max_length: 4000 } },
    ]);
  });
});
