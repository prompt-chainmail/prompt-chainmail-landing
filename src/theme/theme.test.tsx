import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "../theme/theme-provider";
import { SiteHeader } from "../components/SiteHeader";
import { MemoryRouter } from "react-router";

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("dark");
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
  });
});
