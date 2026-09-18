import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlaygroundTerminal } from "./PlaygroundTerminal";

afterEach(() => {
  cleanup();
});

describe("PlaygroundTerminal", () => {
  it("copies the displayed output from the header", async () => {
    const user = userEvent.setup();
    render(
      <PlaygroundTerminal
        status="ready"
        kind="live"
        json={{ success: true, context: { blocked: false } } as never}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Copy output" }));
    expect(await navigator.clipboard.readText()).toContain('"success": true');
  });
});
