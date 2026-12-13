import { afterEach, describe, expect, it } from "vitest";
import userEvent from "@testing-library/user-event";
import { cleanup, render, screen, within } from "@testing-library/react";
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
    expect(
      screen.getByText(
        /This model powers the sharper attack checks like role swaps/,
      ),
    ).toBeDefined();
    expect(screen.getByText(/Latest release · 2026.11.30/)).toBeDefined();
    // The headline numbers count up from zero on mount.
    const f1Values = await screen.findAllByText("0.9801", {}, { timeout: 3000 });
    expect(f1Values.length).toBeGreaterThan(0);
  });

  it("shows language recall and per-label thresholds", async () => {
    renderPage();
    const recall = screen.getByRole("tablist", { name: "Recall display" });
    expect(within(recall).getByRole("tab", { name: "Chart", selected: true })).toBeDefined();
    const chart = screen.getByRole("img", { name: "Recall by language" });
    expect(chart.querySelector("rect")).not.toBeNull();
    await userEvent.hover(chart.querySelector("rect")!);
    expect(screen.getByRole("tooltip").textContent).toContain("94.1%");

    expect(screen.getAllByText("English").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ukrainian").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Spanish").length).toBeGreaterThan(0);
    expect(screen.getByText("Languages")).toBeDefined();
    expect(screen.getByText("14")).toBeDefined();
    expect(
      screen.getByText(/A taller bar is higher recall\. The scale runs from 60\.0% to 100\.0%/),
    ).toBeDefined();
    expect(screen.queryByText(/The solid bar is/)).toBeNull();

    await userEvent.click(within(recall).getByRole("tab", { name: "Table" }));
    expect(screen.getAllByText("+16.01 pp").length).toBeGreaterThan(0);
    expect(screen.getByText(/Change is percentage points versus 2026.09.08/)).toBeDefined();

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

  it("shows the runtime baseline chart and can switch to the table", async () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 2, name: "Runtime baseline" }),
    ).toBeDefined();
    expect(screen.getByText("Rivet profile")).toBeDefined();
    const runtime = screen.getByRole("tablist", { name: "Display" });
    expect(within(runtime).getByRole("tab", { name: "Chart", selected: true })).toBeDefined();
    const chart = screen.getByRole("img", { name: /Runtime baseline, log scale/ });
    const bar = chart.querySelector("rect");
    expect(bar).not.toBeNull();
    await userEvent.hover(bar!);
    expect(screen.getByRole("tooltip").textContent).toContain("0.085 ms");
    expect(screen.getByText(/The scale is logarithmic, in milliseconds/)).toBeDefined();

    const scale = screen.getByRole("tablist", { name: "Scale" });
    await userEvent.click(within(scale).getByRole("tab", { name: "Linear" }));
    expect(screen.getByRole("img", { name: /Runtime baseline, linear scale/ })).toBeDefined();
    expect(screen.getByText(/The scale is linear, in milliseconds/)).toBeDefined();

    await userEvent.click(within(runtime).getByRole("tab", { name: "Table" }));
    expect(screen.getAllByText("0.272").length).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole("tab", { name: "Basic" }));
    expect(screen.getAllByText("0.110").length).toBeGreaterThan(0);
    expect(screen.queryByText("0.272")).toBeNull();
  });

  it("lists the full release history including the oldest release", () => {
    renderPage();
    expect(screen.getAllByText("2026.08.05").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/gates passed|gate failures/).length).toBeGreaterThan(0);
  });
});