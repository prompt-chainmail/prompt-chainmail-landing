import { afterEach, describe, expect, it } from "vitest";
import userEvent from "@testing-library/user-event";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { ThemeProvider } from "@/theme/theme-provider";
import {
  deltaTone,
  formatDelta,
  formatMetric,
  languageCodes,
  languageLabel,
  latestRelease,
  previousRelease,
  releases,
  type ReleaseMetrics,
} from "@/data/model-releases";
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

function requirePreviousRelease() {
  if (!previousRelease) {
    throw new Error("expected the catalog to hold at least two releases");
  }
  return previousRelease;
}

const percent1 = (value: number) => `${(value * 100).toFixed(1)}%`;
const percent2 = (value: number) => `${(value * 100).toFixed(2)}%`;

const METRIC_CARDS: Array<{ metric: keyof ReleaseMetrics; lowerIsBetter?: boolean }> = [
  { metric: "attack_f1" },
  { metric: "attack_precision" },
  { metric: "attack_recall" },
  { metric: "benign_false_positive_rate", lowerIsBetter: true },
  { metric: "macro_f1" },
  { metric: "macro_recall" },
];

function languageDelta(code: string): number | undefined {
  const recall = latestRelease.per_language[code]?.recall;
  const previous = previousRelease?.per_language[code]?.recall;
  if (recall === undefined || previous === undefined) {
    return undefined;
  }
  return recall - previous;
}

describe("ClassifierPage", () => {
  it("renders the latest release headline metrics", async () => {
    const previous = requirePreviousRelease();
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: "Classifier" }),
    ).toBeDefined();
    expect(
      screen.getByText(
        /This model powers the sharper attack checks like role swaps/,
      ),
    ).toBeDefined();
    expect(
      screen.getByText(`Latest release · ${latestRelease.version}`),
    ).toBeDefined();
    // The headline numbers count up from zero on mount.
    const f1Values = await screen.findAllByText(
      formatMetric(latestRelease.metrics.attack_f1),
      {},
      { timeout: 3000 },
    );
    expect(f1Values.length).toBeGreaterThan(0);

    for (const card of METRIC_CARDS) {
      const delta =
        latestRelease.metrics[card.metric] - previous.metrics[card.metric];
      const deltas = screen.getAllByText(
        `${formatDelta(delta)} vs ${previous.version}`,
      );
      expect(deltas.length).toBeGreaterThan(0);
      expect(deltas[0]?.className).toContain(
        deltaTone(delta, card.lowerIsBetter),
      );
    }

    expect(
      screen.getByRole("button", { name: "Attack F1: Higher is better." }),
    ).toBeDefined();
    expect(
      screen.getByRole("button", {
        name: "Benign false-positive rate: Lower is better.",
      }),
    ).toBeDefined();
    await userEvent.hover(
      screen.getByRole("button", { name: "Attack precision: Higher is better." }),
    );
    expect((await screen.findByRole("tooltip")).textContent).toBe(
      "Higher is better.",
    );
  });

  it("colors any improvement green and keeps small regressions muted", () => {
    expect(deltaTone(0.0005)).toBe("text-emerald-500");
    expect(deltaTone(-0.0014, true)).toBe("text-emerald-500");
    expect(deltaTone(-0.0038)).toBe("text-muted-foreground");
    expect(deltaTone(-0.0196)).toBe("text-red-400");
    expect(deltaTone(0)).toBe("text-muted-foreground");
  });

  it("shows language recall and per-label thresholds", async () => {
    const previous = requirePreviousRelease();
    renderPage();
    const recall = screen.getByRole("combobox", { name: "Recall display" });
    expect(recall).toHaveValue("chart");
    const chart = screen.getByRole("img", { name: "Recall by language" });
    expect(chart.querySelector("rect")).not.toBeNull();
    await userEvent.hover(chart.querySelector("rect")!);
    const codes = languageCodes(latestRelease);
    const firstCode = codes[0];
    const firstRecall = latestRelease.per_language[firstCode]?.recall ?? 0;
    const tooltip = screen.getByRole("tooltip");
    expect(tooltip.textContent).toContain(percent1(firstRecall));
    expect(tooltip.textContent).toContain(languageLabel(firstCode));

    for (const code of codes) {
      expect(
        screen.getAllByText(languageLabel(code)).length,
      ).toBeGreaterThan(0);
    }
    expect(screen.getByText("Languages")).toBeDefined();
    expect(
      screen.getAllByText(String(codes.length)).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText(
        /A taller bar is higher recall\. The scale runs from \d+\.\d% to 100\.0%/,
      ),
    ).toBeDefined();
    expect(screen.queryByText(/The solid bar is/)).toBeNull();

    await userEvent.selectOptions(recall, "table");
    const deltas = codes
      .map((code) => ({ code, delta: languageDelta(code) }))
      .filter(
        (row): row is { code: string; delta: number } =>
          row.delta !== undefined,
      );
    expect(deltas.length).toBeGreaterThan(0);
    const lowest = deltas.reduce((a, b) => (b.delta < a.delta ? b : a));
    const highest = deltas.reduce((a, b) => (b.delta > a.delta ? b : a));
    const lowestCells = screen.getAllByText(formatDelta(lowest.delta));
    expect(lowestCells.length).toBeGreaterThan(0);
    expect(lowestCells[0]?.className).toContain(deltaTone(lowest.delta));
    const highestCells = screen.getAllByText(formatDelta(highest.delta));
    expect(highestCells.length).toBeGreaterThan(0);
    expect(highestCells[0]?.className).toContain(deltaTone(highest.delta));
    const versionPattern = previous.version.replace(/\./g, "\\.");
    expect(
      screen.getByText(
        new RegExp(`Change is percentage points versus ${versionPattern}`),
      ),
    ).toBeDefined();

    const firstLabel = latestRelease.labels[0];
    expect(screen.getByText(firstLabel)).toBeDefined();
    const firstThreshold = (
      latestRelease.thresholds[firstLabel] ?? 0
    ).toFixed(2);
    expect(
      screen.getAllByText(firstThreshold).length,
    ).toBeGreaterThan(0);
  });

  it("switches the performance chart between metrics", async () => {
    renderPage();
    const metric = screen.getByRole("combobox", { name: "Metric" });
    await userEvent.selectOptions(metric, "attack_recall");
    expect(
      screen.getAllByText(
        formatMetric(latestRelease.metrics.attack_recall),
      ).length,
    ).toBeGreaterThan(0);

    await userEvent.selectOptions(metric, "benign_false_positive_rate");
    expect(
      screen.getAllByText(
        percent2(latestRelease.metrics.benign_false_positive_rate),
      ).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(/Lower is better/)).toBeDefined();
  });

  it("shows the runtime baseline chart and can switch to the table", async () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 2, name: "Runtime baseline" }),
    ).toBeDefined();
    expect(screen.getByText("Rivet profile")).toBeDefined();
    const runtime = screen.getByRole("combobox", { name: "Display" });
    expect(runtime).toHaveValue("chart");
    const chart = screen.getByRole("img", { name: /Runtime baseline, log scale/ });
    const bar = chart.querySelector("rect");
    expect(bar).not.toBeNull();
    await userEvent.hover(bar!);
    expect(screen.getByRole("tooltip").textContent).toContain("0.085 ms");
    expect(screen.getByText(/The scale is logarithmic, in milliseconds/)).toBeDefined();

    const scale = screen.getByRole("combobox", { name: "Scale" });
    await userEvent.selectOptions(scale, "linear");
    expect(screen.getByRole("img", { name: /Runtime baseline, linear scale/ })).toBeDefined();
    expect(screen.getByText(/The scale is linear, in milliseconds/)).toBeDefined();

    await userEvent.selectOptions(runtime, "table");
    expect(screen.getAllByText("0.272").length).toBeGreaterThan(0);

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Rivet profile" }), "basic");
    expect(screen.getAllByText("0.110").length).toBeGreaterThan(0);
    expect(screen.queryByText("0.272")).toBeNull();
  });

  it("lists the full release history including the oldest release", () => {
    renderPage();
    const oldest = releases[releases.length - 1];
    expect(screen.getAllByText(oldest.version).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/gates passed|gate failures/).length).toBeGreaterThan(0);
  });
});