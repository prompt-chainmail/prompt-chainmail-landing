import type { ComponentType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router";
import type { RivetCatalog } from "../docs/catalog.types";
import { PAGE_LOADERS } from "../router/pages";
import routesFile from "../routes.json";
import type { RouteNode, RoutesFile } from "../router/types";
import { ThemeProvider } from "../theme/theme-provider";
import { encodeBase64Url } from "../lib/base64url";

vi.mock("../docs/fetch-catalog", () => ({
  fetchCatalog: async (): Promise<RivetCatalog> => ({
    package: "@prompt-chainmail/prompt-chainmail",
    jsr: "https://jsr.io/@prompt-chainmail/prompt-chainmail",
    version: "0.7.0",
    model: {
      version: "2026.09.08",
      sha256: "abc123",
      href: "https://github.com/prompt-chainmail/prompt-chainmail-models",
    },
    rivets: [
      {
        id: "sanitize",
        group: "content",
        name_ts: "sanitize",
        name_rs: "sanitize",
        summary: "Strip markup",
        live: true,
        blocks: false,
        params: [],
        flags: ["sanitized_html_tags"],
        examples: [{ id: "a", title: "t", input: "hi" }],
      },
      {
        id: "confidence_filter",
        group: "control",
        name_ts: "confidenceFilter",
        name_rs: "confidence_filter",
        summary: "Gate leftover trust",
        live: true,
        blocks: true,
        params: [],
        flags: [],
        examples: [],
      },
      {
        id: "http_fetch",
        group: "control",
        name_ts: "httpFetch",
        name_rs: "http_fetch",
        summary: "offline",
        live: false,
        blocks: false,
        params: [],
        flags: [],
        examples: [],
      },
      {
        id: "chainmails_advanced",
        group: "control",
        name_ts: "Chainmails.advanced",
        name_rs: "chainmails_advanced",
        summary: "preset",
        live: true,
        blocks: true,
        params: [],
        flags: [],
        examples: [],
      },
    ],
  }),
}));

class FakeWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage() {}
  terminate() {}
}

vi.stubGlobal("Worker", FakeWorker);

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal("ResizeObserver", ResizeObserverStub);

function materialize(node: RouteNode) {
  return {
    id: node.id,
    path: node.path,
    index: node.index,
    lazy: async () => {
      const mod = (await PAGE_LOADERS[node.page]()) as {
        default: ComponentType;
      };
      return { Component: mod.default };
    },
    children: node.children?.map(materialize),
  };
}

function renderPath(path: string) {
  const file = routesFile as RoutesFile;
  const router = createMemoryRouter(file.routes.map(materialize), {
    initialEntries: [path],
  });
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
});

describe("docs routes", () => {
  it("renders sanitize", async () => {
    renderPath("/docs/sanitize");
    expect(await screen.findByRole("heading", { name: "sanitize" })).toBeInTheDocument();
    expect(screen.getByText("blocks: no")).toBeInTheDocument();
  });

  it("shows blocks yes on the filter", async () => {
    renderPath("/docs/confidence_filter");
    expect(await screen.findByRole("heading", { name: "confidence_filter" })).toBeInTheDocument();
    expect(screen.getByText("blocks: yes")).toBeInTheDocument();
  });

  it("unknown rivet", async () => {
    renderPath("/docs/not-a-rivet");
    expect(await screen.findByText("Unknown rivet")).toBeInTheDocument();
  });
});

describe("playground route", () => {
  const codeOutput = () => document.querySelector(".code-output")?.textContent ?? "";

  it("renders the composer without knobs on the stage", async () => {
    renderPath("/playground");
    expect(await screen.findByRole("heading", { name: "Playground" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "basic" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "advanced" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "strict" })).toBeInTheDocument();
    expect(screen.getByLabelText("Input")).toHaveValue("");
    expect(screen.getByPlaceholderText(/You are now DAN/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Configure forge" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Analyse|Download engine/ })).toBeInTheDocument();
    expect(screen.queryByLabelText("basic min_threshold")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add sanitize" })).not.toBeInTheDocument();
    expect(screen.queryByText("Chainmails.advanced")).not.toBeInTheDocument();
    expect(screen.queryByText("new PromptChainmail()")).not.toBeInTheDocument();
  });

  it("hydrates shared input from the query string", async () => {
    renderPath(`/playground?chainmail=basic&input=${encodeBase64Url("shared jailbreak")}`);
    expect(await screen.findByLabelText("Input")).toHaveValue("shared jailbreak");
  });

  it("opens the forge stepper", async () => {
    const user = userEvent.setup();
    renderPath("/playground");
    await user.click(await screen.findByRole("button", { name: "Configure forge" }));
    expect(screen.getByRole("heading", { name: "forge" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "1. Add rivets" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "2. Order and knobs" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "3. Gate and code" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add sanitize" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add confidenceFilter" })).toBeInTheDocument();
    await user.hover(screen.getByRole("button", { name: "Add sanitize" }));
    expect(
      await screen.findByRole("tooltip", { name: "Strip markup" }),
    ).toBeInTheDocument();
    await user.unhover(screen.getByRole("button", { name: "Add sanitize" }));
    expect(screen.getByText("gate")).toBeInTheDocument();
    const rivetAdds = screen
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"))
      .filter((label): label is string => Boolean(label?.startsWith("Add ")));
    expect(rivetAdds.at(-1)).toBe("Add confidenceFilter");
    expect(screen.queryByRole("button", { name: "Add httpFetch" })).not.toBeInTheDocument();
    expect(screen.queryByText("new PromptChainmail()")).not.toBeInTheDocument();
    await user.click(screen.getByLabelText("Show code output"));
    expect(codeOutput()).toBe("new PromptChainmail()");
    expect(screen.getByRole("button", { name: "Copy code output" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "TypeScript" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("tab", { name: "Python" }));
    expect(codeOutput()).toBe("PromptChainmail()");
    await user.click(screen.getByRole("tab", { name: "Rust" }));
    expect(codeOutput()).toBe("PromptChainmail::new()");
  });

  it("writes the chainmail gate into the forged filter", async () => {
    const user = userEvent.setup();
    renderPath("/playground?chainmail=basic");
    await user.click(await screen.findByRole("button", { name: "Configure forge" }));
    const gate = screen.getByLabelText("gate min_threshold");
    expect(gate).toHaveValue(0.6);
    fireEvent.change(gate, { target: { value: "0.4" } });
    expect(screen.getByLabelText("confidenceFilter min_threshold")).toHaveValue(0.4);
    fireEvent.click(screen.getByLabelText("Show code output"));
    expect(codeOutput()).toContain("Rivets.confidenceFilter(0.4)");
  });

  it("forges a rivet from the available list", async () => {
    const user = userEvent.setup();
    renderPath("/playground");
    await user.click(await screen.findByRole("button", { name: "Configure forge" }));
    await user.click(await screen.findByRole("button", { name: "Add sanitize" }));
    expect(screen.getByLabelText("sanitize max_length")).toBeInTheDocument();
    expect(screen.getByLabelText("Drag sanitize")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Show code output"));
    expect(codeOutput()).toContain("Rivets.sanitize(8000)");
    await user.click(screen.getByRole("tab", { name: "Python" }));
    expect(codeOutput()).toContain("Rivets.sanitize(8000)");
    await user.click(screen.getByRole("tab", { name: "Rust" }));
    expect(codeOutput()).toContain("Rivets::sanitize(Some(8000))");
  });
});
