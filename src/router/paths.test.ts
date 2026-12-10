import { describe, expect, it } from "vitest";
import { href, navItems, pageIds, playgroundHref, routes } from "./paths";
import { PAGE_LOADERS } from "./pages";
import { protectLabel, runDisabled, runLabel } from "../playground/evaluator-state";
import { filterRivets } from "../docs/search";
import {
  assertUniqueSlugs,
  parseBlogMarkdown,
  publishedPosts,
} from "../blog/frontmatter";
import type { RivetEntry } from "../docs/catalog.types";

describe("routes.json", () => {
  it("maps docs_rivet to a generatePath pattern", () => {
    expect(href("docs_rivet", { rivet_id: "sanitize" })).toBe("/docs/sanitize");
    expect(href("blog_post", { slug: "what-is-chainmail" })).toBe(
      "/blog/what-is-chainmail",
    );
    expect(href("home")).toBe("/");
    expect(href("playground")).toBe("/playground");
    expect(playgroundHref()).toBe("/playground?chainmail=basic");
    expect(playgroundHref("advanced")).toBe("/playground?chainmail=advanced");
  });

  it("hides Blog from the header while the post is unpublished", () => {
    expect(navItems().map((item) => item.label)).toEqual([
      "Docs",
      "Playground",
      "Classifier",
    ]);
    expect(navItems().find((item) => item.id === "playground")?.to).toBe(
      "/playground?chainmail=basic",
    );
  });

  it("has a lazy module for every page id", () => {
    for (const page of pageIds(routes.routes)) {
      expect(PAGE_LOADERS[page], page).toBeTypeOf("function");
    }
  });
});

describe("evaluator run button", () => {
  it("disables until ready", () => {
    expect(
      runDisabled({
        live: true,
        status: "downloading",
        paramsValid: true,
        protectPending: false,
      }),
    ).toBe(true);
    expect(
      runDisabled({
        live: true,
        status: "warming",
        paramsValid: true,
        protectPending: false,
      }),
    ).toBe(true);
    expect(
      runDisabled({
        live: true,
        status: "ready",
        paramsValid: true,
        protectPending: false,
      }),
    ).toBe(false);
    expect(
      runDisabled({
        live: true,
        status: "ready",
        paramsValid: true,
        protectPending: false,
        hasInput: false,
      }),
    ).toBe(true);
  });

  it("disables while a protect fetch is in flight", () => {
    expect(
      runDisabled({
        live: true,
        status: "ready",
        paramsValid: true,
        protectPending: true,
      }),
    ).toBe(true);
    expect(runLabel("ready", true)).toBe("Running");
    expect(protectLabel("ready", false)).toBe("Analyse");
    expect(protectLabel("ready", true)).toBe("Analysing");
    expect(protectLabel("warming", false)).toBe("Warming classifier");
  });
});

describe("docs search", () => {
  const rivets = [
    {
      id: "sanitize",
      summary: "Strip markup",
      name_ts: "sanitize",
      flags: ["sanitized_html_tags"],
    },
    {
      id: "sql_injection",
      summary: "SQL payloads",
      name_ts: "sqlInjection",
      flags: ["sql_injection"],
    },
  ] as RivetEntry[];

  it("filters by id and summary", () => {
    expect(filterRivets(rivets, "sql").map((r) => r.id)).toEqual([
      "sql_injection",
    ]);
    expect(filterRivets(rivets, "markup").map((r) => r.id)).toEqual([
      "sanitize",
    ]);
  });
});

describe("blog frontmatter", () => {
  it("rejects missing slug", () => {
    expect(() =>
      parseBlogMarkdown(
        "---\ntitle: A\ndescription: B\ndate: 2026-09-07\nauthor: x\ndraft: false\n---\n",
        "<p></p>",
      ),
    ).toThrow(/slug/);
  });

  it("omits drafts", () => {
    const live = parseBlogMarkdown(
      "---\ntitle: A\ndescription: B\ndate: 2026-09-07\nslug: a\nauthor: x\ndraft: false\n---\n",
      "<p>a</p>",
    );
    const draft = parseBlogMarkdown(
      "---\ntitle: C\ndescription: D\ndate: 2026-09-08\nslug: c\nauthor: x\ndraft: true\n---\n",
      "<p>c</p>",
    );
    expect(publishedPosts([live, draft]).map((p) => p.meta.slug)).toEqual(["a"]);
  });

  it("rejects duplicate slugs", () => {
    const a = parseBlogMarkdown(
      "---\ntitle: A\ndescription: B\ndate: 2026-09-07\nslug: a\nauthor: x\ndraft: false\n---\n",
      "<p>a</p>",
    );
    expect(() => assertUniqueSlugs([a, a])).toThrow(/Duplicate/);
  });
});
