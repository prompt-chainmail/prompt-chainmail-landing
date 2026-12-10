import { afterEach, describe, expect, it } from "vitest";
import userEvent from "@testing-library/user-event";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { ThemeProvider } from "@/theme/theme-provider";
import ClassifierPage from "./ClassifierPage";

afterEach(() => {
  cleanup();
});

function renderPage() {
  return render(
    <ThemeProvider>
      <MemoryRouter>
        <ClassifierPage />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe("ClassifierPage", () => {
  it("renders the latest release headline metrics", async () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: "Classifier" }),
    ).toBeDefined();
    expect(screen.getByText(/Latest release · 2026.11.30/)).toBeDefined();
    // The headline numbers count up from zero on mount.
    const f1Values = await screen.findAllByText("0.9801", {}, { timeout: 3000 });
    expect(f1Values.length).toBeGreaterThan(0);
  });

  it("shows language recall and per-label thresholds", () => {
    renderPage();
    expect(screen.getByText("English")).toBeDefined();
    expect(screen.getByText("Ukrainian")).toBeDefined();
    expect(screen.getByText("instruction_override")).toBeDefined();
    expect(screen.getAllByText("0.95").length).toBeGreaterThan(0);
  });

  it("switches the performance chart between metrics", async () => {
    renderPage();
    const recallTab = screen.getByRole("tab", { name: "Recall" });
    await userEvent.click(recallTab);
    expect(screen.getAllByText("0.9635").length).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole("tab", { name: "FPR" }));
    expect(screen.getAllByText("0.46%").length).toBeGreaterThan(0);
    expect(screen.getByText(/Lower is better/)).toBeDefined();
  });

  it("lists the full release history including the oldest release", () => {
    renderPage();
    expect(screen.getAllByText("2026.08.05").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/gates passed|gate failures/).length).toBeGreaterThan(0);
  });
});