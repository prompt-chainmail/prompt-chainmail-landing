import { describe, expect, it } from "vitest";
import { encodeBase64Url } from "@/lib/base64url";
import {
  readSharedInput,
  SHARE_INPUT_PARAM,
  writeSharedInput,
} from "./share-input";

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
});
