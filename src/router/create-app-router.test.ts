import { afterEach, describe, expect, it } from "vitest";
import { createAppRouter } from "./create-app-router";

afterEach(() => {
  window.location.hash = "";
});

describe("createAppRouter", () => {
  it("reads the route from the URL hash", () => {
    window.location.hash = "#/docs";
    const router = createAppRouter();
    expect(router.state.location.pathname).toBe("/docs");
  });
});
