import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CopyButton, CopyToClipboard } from "./CopyToClipboard";

afterEach(() => {
  cleanup();
});

describe("CopyButton", () => {
  it("copies text with the shared clipboard helper", async () => {
    const user = userEvent.setup();
    render(<CopyButton text="standing by" label="Copy output" />);
    await user.click(screen.getByRole("button", { name: "Copy output" }));
    expect(await navigator.clipboard.readText()).toBe("standing by");
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
  });
});

describe("CopyToClipboard", () => {
  it("copies wrapped text", async () => {
    const user = userEvent.setup();
    render(
      <CopyToClipboard text="new PromptChainmail();" label="Copy code output">
        <pre>new PromptChainmail();</pre>
      </CopyToClipboard>,
    );
    await user.click(screen.getByRole("button", { name: "Copy code output" }));
    expect(await navigator.clipboard.readText()).toBe("new PromptChainmail();");
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
  });
});
