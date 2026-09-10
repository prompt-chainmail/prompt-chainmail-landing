import { describe, expect, it } from "vitest";
import { tokenize } from "./syntax-tokens";

describe("syntax tokens", () => {
  it("marks types, keywords, and numbers", () => {
    const kinds = tokenize("new PromptChainmail().forge(Rivets.sanitize(8000))").map(
      (token) => `${token.kind}:${token.value}`,
    );
    expect(kinds).toContain("kw:new");
    expect(kinds).toContain("type:PromptChainmail");
    expect(kinds).toContain("type:Rivets");
    expect(kinds).toContain("num:8000");
  });

  it("keeps rust punctuation intact", () => {
    const values = tokenize("PromptChainmail::new().forge(Rivets::sanitize(Some(8000)))").map(
      (token) => token.value,
    );
    expect(values.join("")).toBe(
      "PromptChainmail::new().forge(Rivets::sanitize(Some(8000)))",
    );
    expect(values).toContain("::");
    expect(values).toContain("Some");
  });
});
