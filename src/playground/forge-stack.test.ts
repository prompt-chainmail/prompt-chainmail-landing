import { describe, expect, it } from "vitest";
import type { RivetEntry } from "@/docs/catalog.types";
import {
  appendLink,
  filterGate,
  forgeSource,
  isForgeableRivet,
  makeLink,
  moveLink,
  reorderLinks,
  setFilterGate,
  setLinkParam,
  sortForgeableRivets,
  stackFromPreset,
} from "./forge-stack";

const rivet = (id: string, live: boolean): RivetEntry => ({
  id,
  group: "control",
  name_ts: id,
  name_rs: id,
  summary: "",
  live,
  blocks: false,
  params: [],
  flags: [],
  examples: [],
});

describe("forge-stack", () => {
  it("excludes presets and offline rivets", () => {
    expect(isForgeableRivet(rivet("sanitize", true))).toBe(true);
    expect(isForgeableRivet(rivet("http_fetch", false))).toBe(false);
    expect(isForgeableRivet(rivet("chainmails_advanced", true))).toBe(false);
  });

  it("lists the trust gate last", () => {
    expect(
      sortForgeableRivets([
        rivet("confidence_filter", true),
        rivet("sanitize", true),
        rivet("rate_limit", true),
      ]).map((entry) => entry.id),
    ).toEqual(["sanitize", "rate_limit", "confidence_filter"]);
  });

  it("keeps the trust gate last when other rivets are added", () => {
    const gate = makeLink("confidence_filter");
    const sanitize = makeLink("sanitize");
    const pattern = makeLink("pattern_detection");
    expect(appendLink([gate], sanitize).map((link) => link.rivet_id)).toEqual([
      "sanitize",
      "confidence_filter",
    ]);
    expect(
      appendLink([sanitize, gate], pattern).map((link) => link.rivet_id),
    ).toEqual(["sanitize", "pattern_detection", "confidence_filter"]);
    expect(
      appendLink([sanitize], gate).map((link) => link.rivet_id),
    ).toEqual(["sanitize", "confidence_filter"]);
  });

  it("puts params on sanitize and the filter", () => {
    const sanitize = makeLink("sanitize");
    expect(sanitize.params).toEqual({ max_length: 8000 });
    const filter = makeLink("confidence_filter");
    expect(filter.params).toEqual({ min_threshold: 0.6 });
    expect(filter.params.max_threshold).toBeUndefined();
  });

  it("seeds named chainmails with their gate", () => {
    const basic = stackFromPreset("basic");
    expect(basic.map((link) => link.rivet_id)).toEqual([
      "sanitize",
      "pattern_detection",
      "role_confusion",
      "delimiter_confusion",
      "confidence_filter",
    ]);
    expect(basic.at(-1)?.params.min_threshold).toBe(0.6);
    const advanced = stackFromPreset("advanced").map((link) => link.rivet_id);
    expect(advanced).toContain("side_channel");
    expect(advanced.indexOf("side_channel")).toBe(
      advanced.indexOf("tool_use_hijacking") + 1,
    );
    expect(stackFromPreset("strict").map((link) => link.rivet_id)).toContain(
      "side_channel",
    );
    expect(stackFromPreset("strict").at(-2)?.params.min_threshold).toBe(0.8);
    expect(filterGate(stackFromPreset("basic"))).toBe(0.6);
    expect(filterGate(setFilterGate(stackFromPreset("basic"), 0.4))).toBe(0.4);
  });

  it("reorders and edits params", () => {
    const a = makeLink("sanitize");
    const b = makeLink("pattern_detection");
    const moved = moveLink([a, b], a.key, 1);
    expect(moved.map((link) => link.rivet_id)).toEqual([
      "pattern_detection",
      "sanitize",
    ]);
    expect(setLinkParam([a], a.key, "max_length", 512)[0].params.max_length).toBe(
      512,
    );
    expect(
      reorderLinks([a, b], b.key, a.key).map((link) => link.rivet_id),
    ).toEqual(["pattern_detection", "sanitize"]);
  });

  it("prints the fluent forge source", () => {
    const sanitize = makeLink("sanitize");
    const filter = makeLink("confidence_filter");
    const rivets = [
      { ...rivet("sanitize", true), name_ts: "sanitize", name_rs: "sanitize" },
      {
        ...rivet("confidence_filter", true),
        name_ts: "confidenceFilter",
        name_rs: "confidence_filter",
      },
    ];
    expect(forgeSource([sanitize, filter], rivets)).toBe(
      "new PromptChainmail()\n  .forge(Rivets.sanitize(8000))\n  .forge(Rivets.confidenceFilter(0.6));",
    );
    expect(forgeSource([sanitize, filter], rivets, "py")).toBe(
      "(\n    PromptChainmail()\n    .forge(Rivets.sanitize(8000))\n    .forge(Rivets.confidence_filter(0.6))\n)",
    );
    expect(forgeSource([sanitize, filter], rivets, "rs")).toBe(
      "PromptChainmail::new()\n    .forge(Rivets::sanitize(Some(8000)))\n    .forge(Rivets::confidence_filter(0.6, None));",
    );
    expect(forgeSource([makeLink("rate_limit")], [rivet("rate_limit", true)], "rs")).toBe(
      "PromptChainmail::new()\n    .forge(Rivets::rate_limit_filter(Some(100), Some(60000), None, None));",
    );
    expect(forgeSource([], rivets, "py")).toBe("PromptChainmail()");
    expect(forgeSource([], rivets, "rs")).toBe("PromptChainmail::new()");
  });
});
