import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { ThemeProvider } from "@/theme/theme-provider";
import { SiteHeader } from "./SiteHeader";

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("dark");
  document.documentElement.removeAttribute("data-theme");
  localStorage.clear();
});

function renderHeader() {
  render(
    <ThemeProvider>
      <MemoryRouter>
        <SiteHeader />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe("site header mobile menu", () => {
  it("opens page and GitHub links, then closes them", async () => {
    const user = userEvent.setup();
    renderHeader();

    expect(screen.queryByRole("navigation", { name: "Primary mobile" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const menu = screen.getByRole("navigation", { name: "Primary mobile" });
    expect(within(menu).getByRole("link", { name: "Docs" })).toBeInTheDocument();
    expect(within(menu).getByRole("link", { name: "Playground" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "TypeScript" })).toHaveAttribute(
      "href",
      "https://github.com/prompt-chainmail/prompt-chainmail-ts",
    );

    await user.click(within(menu).getByRole("link", { name: "Docs" }));
    expect(screen.queryByRole("navigation", { name: "Primary mobile" })).not.toBeInTheDocument();
  });

  it("closes on Escape", async () => {
    const user = userEvent.setup();
    renderHeader();
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("navigation", { name: "Primary mobile" })).not.toBeInTheDocument();
  });
});
