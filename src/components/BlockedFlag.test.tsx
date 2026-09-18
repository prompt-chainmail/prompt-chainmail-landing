import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BlockedFlag } from "./BlockedFlag";

afterEach(() => {
  cleanup();
});

describe("BlockedFlag", () => {
  it("does not copy while waiting", () => {
    render(<BlockedFlag blocked={null} output='{"ok":true}' />);
    expect(screen.getByRole("button", { name: "Waiting" })).toBeDisabled();
  });

  it("copies passed output", async () => {
    const user = userEvent.setup();
    render(<BlockedFlag blocked={false} output='{"blocked":false}' />);
    const status = screen.getByRole("button", { name: "Passed, Copy output" });
    await user.click(status);
    expect(await navigator.clipboard.readText()).toBe('{"blocked":false}');
    expect(screen.getByRole("button", { name: "Passed, Copy output" })).toHaveTextContent(
      "Copied",
    );
  });

  it("copies blocked output", async () => {
    const user = userEvent.setup();
    render(<BlockedFlag blocked={true} output='{"blocked":true}' />);
    await user.click(screen.getByRole("button", { name: "Blocked, Copy output" }));
    expect(await navigator.clipboard.readText()).toBe('{"blocked":true}');
  });
});
