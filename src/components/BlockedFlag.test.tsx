import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { BlockedFlag } from "./BlockedFlag";

afterEach(() => {
  cleanup();
});

describe("BlockedFlag", () => {
  it("shows a waiting status", () => {
    render(<BlockedFlag blocked={null} />);
    expect(screen.getByRole("status", { name: "Waiting" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Waiting" })).not.toBeInTheDocument();
  });

  it("shows safe without a copy action", () => {
    render(<BlockedFlag blocked={false} />);
    expect(screen.getByRole("status", { name: "safe" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Copy output/ })).not.toBeInTheDocument();
  });

  it("shows unsafe with the safety score", () => {
    render(<BlockedFlag blocked={true} confidence={0.4} />);
    expect(screen.getByRole("status", { name: "unsafe, safety 0.40" })).toBeInTheDocument();
    expect(screen.getByText("safety 0.40")).toBeInTheDocument();
  });
});
