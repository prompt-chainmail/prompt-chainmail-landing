import { describe, expect, it } from "vitest";
import { rivetCatalogId, rivetFactoryName } from "./catalog-id";

describe("rivetCatalogId", () => {
  it("keeps rateLimitFilter on the rate_limit catalog id", () => {
    expect(rivetCatalogId("rateLimitFilter")).toBe("rate_limit");
  });

  it("snakes other rivet names", () => {
    expect(rivetCatalogId("sideChannel")).toBe("side_channel");
    expect(rivetCatalogId("sanitize")).toBe("sanitize");
  });
});

describe("rivetFactoryName", () => {
  it("maps rate_limit to rateLimitFilter", () => {
    expect(rivetFactoryName("rate_limit")).toBe("rateLimitFilter");
    expect(rivetFactoryName("side_channel")).toBe("sideChannel");
  });
});
