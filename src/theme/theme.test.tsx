import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "../theme/theme-provider";
import { SiteHeader } from "../components/SiteHeader";
import { useThemeMode } from "../components/ChainmailFlow/components/theme-context";
import { MemoryRouter } from "react-router";

const originalMatchMedia = window.matchMedia;

function FlowThemeProbe() {
  const mode = useThemeMode("auto");
  return <div data-testid="flow-theme">{mode}</div>;
}

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
  document.documentElement.classList.remove("dark");
  document.documentElement.removeAttribute("data-theme");
  localStorage.clear();
});

describe("theme toggle", () => {
  it("sets class dark on html", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <MemoryRouter>
          <SiteHeader />
        </MemoryRouter>
      </ThemeProvider>,
    );
    await user.click(screen.getByLabelText("Toggle dark mode"));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });

  it("publishes light when the OS prefers dark", async () => {
    const user = userEvent.setup();
    window.matchMedia = (query: string) => ({
      matches: query.includes("prefers-color-scheme: dark"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
      onchange: null,
    });
    localStorage.setItem("theme", "light");

    render(
      <ThemeProvider>
        <MemoryRouter>
          <SiteHeader />
          <FlowThemeProbe />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(screen.getByTestId("flow-theme")).toHaveTextContent("light");

    await user.click(screen.getByLabelText("Toggle dark mode"));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(screen.getByTestId("flow-theme")).toHaveTextContent("dark");

    await user.click(screen.getByLabelText("Toggle dark mode"));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(screen.getByTestId("flow-theme")).toHaveTextContent("light");
  });
});
