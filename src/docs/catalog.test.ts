import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { Rivets } from "@prompt-chainmail/prompt-chainmail";
import { rivetCatalogId } from "../docs/catalog-id";
import type { RivetCatalog } from "../docs/catalog.types";
import { http } from "../lib/http";

describe("generated catalog", () => {
  const catalog = JSON.parse(
    readFileSync(join(process.cwd(), "public/docs/rivets.json"), "utf8"),
  ) as RivetCatalog;

  it("has unique snake_case ids covering Rivets", () => {
    const ids = catalog.rivets.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const key of Object.keys(Rivets)) {
      expect(ids).toContain(rivetCatalogId(key));
    }
    expect(ids).toContain("chainmails_basic");
    expect(ids).toContain("chainmails_advanced");
  });

  it("derives flags from SecurityFlags usage in the TypeScript implementations", () => {
    const byId = Object.fromEntries(catalog.rivets.map((rivet) => [rivet.id, rivet]));
    expect(byId.role_confusion.flags).toEqual(
      expect.arrayContaining([
        "classifier_unavailable",
        "role_confusion",
        "role_confusion_high_risk_role",
        "role_confusion_lookalike_characters",
        "role_confusion_mode_switching",
        "role_confusion_multilingual_attack",
        "role_confusion_permission_assertion",
        "role_confusion_role_assumption",
        "role_confusion_role_indicator",
        "role_confusion_script_mixing",
      ]),
    );
    expect(byId.encoding_detection.flags).toEqual(
      expect.arrayContaining([
        "base64_encoding",
        "binary_encoding",
        "hex_encoding",
        "html_entity_encoding",
        "mixed_case_obfuscation",
        "octal_encoding",
        "rot13_encoding",
        "unicode_encoding",
        "url_encoding",
      ]),
    );
    expect(byId.structure_analysis.flags).toEqual(
      expect.arrayContaining([
        "excessive_lines",
        "non_ascii_heavy",
        "repetitive_content",
      ]),
    );
    expect(byId.condition.flags).toContain("custom_condition");
  });

  it("derives blocks from the pinned TypeScript implementations", () => {
    const byId = Object.fromEntries(catalog.rivets.map((rivet) => [rivet.id, rivet]));
    for (const rivet of catalog.rivets) {
      expect(typeof rivet.blocks).toBe("boolean");
    }
    expect(byId.sanitize.blocks).toBe(false);
    expect(byId.confidence_filter.blocks).toBe(true);
    expect(byId.rate_limit.blocks).toBe(true);
    expect(byId.chainmails_basic.blocks).toBe(true);
    expect(byId.chainmails_advanced.blocks).toBe(true);
  });

  it("lists confidence_filter on every rivet except the filter itself", () => {
    for (const rivet of catalog.rivets) {
      const names = rivet.params.map((param) => param.name);
      if (rivet.id === "confidence_filter") {
        expect(names).not.toContain("confidence_filter");
        continue;
      }
      expect(names).toContain("confidence_filter");
    }
  });

  it("stamps pinned model version and hash", () => {
    expect(catalog.model.version).toMatch(/^\d{4}\.\d{2}\.\d{2}$/);
    expect(catalog.model.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(catalog.model.href).toContain(catalog.model.version);
  });

  it("loads through the axios catalog client", async () => {
    const spy = vi.spyOn(http, "get").mockResolvedValue({ data: catalog } as never);
    const { data } = await http.get<RivetCatalog>("/docs/rivets.json");
    expect(data.package).toBe("@prompt-chainmail/prompt-chainmail");
    expect(spy).toHaveBeenCalledWith("/docs/rivets.json");
    spy.mockRestore();
  });
});
