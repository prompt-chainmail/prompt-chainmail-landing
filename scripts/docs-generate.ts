import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { Rivets, Chainmails } from "@prompt-chainmail/prompt-chainmail";
import overlayJson from "../src/docs/rivets.overlay.json" with { type: "json" };
import { rivetCatalogId } from "../src/docs/catalog-id.ts";
import { camelToSnake } from "../src/lib/utils.ts";
import type {
  RivetCatalog,
  RivetEntry,
  RivetOverlay,
  RivetParam,
} from "../src/docs/catalog.types.ts";

const entry = fileURLToPath(import.meta.resolve("@prompt-chainmail/prompt-chainmail"));
const pkgDir = join(dirname(entry), "..");
const pkg = JSON.parse(await readFile(join(pkgDir, "package.json"), "utf8")) as {
  version: string;
};

const dtsRoot = existsSync(join(pkgDir, "_dist/src"))
  ? join(pkgDir, "_dist/src")
  : join(pkgDir, "dist");
const overlay = overlayJson as Record<string, RivetOverlay>;
const PRESET_KEYS = ["basic", "advanced"] as const;

function snakeParams(name: string): string {
  return camelToSnake(name);
}

function parseFunctionFile(filePath: string, exportName: string): {
  summary: string;
  params: RivetParam[];
} {
  const text = ts.sys.readFile(filePath) ?? "";
  const source = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );

  let summary = "";
  const params: RivetParam[] = [];

  const visit = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === exportName) {
      const docs = ts.getJSDocCommentsAndTags(node);
      const comment = docs
        .map((d) => {
          const raw = d.getText(source);
          return raw
            .replace(/^\s*\/\*\*?/, "")
            .replace(/\*\/\s*$/, "")
            .replace(/^\s*\*\s?/gm, "")
            .replace(/@description\s*/g, "")
            .replace(/@param[^\n]*/g, "")
            .replace(/@example[\s\S]*/g, "")
            .trim();
        })
        .filter(Boolean)
        .join(" ")
        .replace(/\s+/g, " ");
      summary = comment.split(". ")[0]?.replace(/\.$/, "") ?? "";
      if (summary.length > 180) {
        summary = `${summary.slice(0, 177)}...`;
      }

      for (const param of node.parameters) {
        if (!ts.isIdentifier(param.name)) {
          continue;
        }
        const type = param.type ? param.type.getText(source) : "unknown";
        if (
          type.includes("=>") ||
          type.includes("Function") ||
          type.includes("ChainmailContext")
        ) {
          continue;
        }
        const entry: RivetParam = {
          name: snakeParams(param.name.text),
          type: type.replace(/\s+/g, " "),
        };
        if (param.initializer) {
          const init = param.initializer.getText(source);
          if (init === "undefined") {
            entry.default = null;
          } else if (init === "true" || init === "false") {
            entry.default = init === "true";
          } else if (!Number.isNaN(Number(init))) {
            entry.default = Number(init);
          } else {
            entry.default = init.replace(/^['"]|['"]$/g, "");
          }
        }
        params.push(entry);
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(source);
  return { summary, params };
}

function dtsFor(nameTs: string): string {
  const folder = camelToSnake(nameTs).replaceAll("_", "-");
  return join(dtsRoot, "rivets", folder, `${folder}.d.ts`);
}

function rivetImplDir(nameTs: string): string {
  const folder = camelToSnake(nameTs).replaceAll("_", "-");
  return join(pkgDir, "src/rivets", folder);
}

function rivetImplPath(nameTs: string): string {
  const folder = camelToSnake(nameTs).replaceAll("_", "-");
  return join(rivetImplDir(nameTs), `${folder}.ts`);
}

function loadSecurityFlagMap(): Record<string, string> {
  const text =
    ts.sys.readFile(join(pkgDir, "src/rivets/rivets.types.ts")) ?? "";
  const map: Record<string, string> = {};
  for (const match of text.matchAll(/([A-Z][A-Z0-9_]*)\s*=\s*"([^"]+)"/g)) {
    map[match[1]] = match[2];
  }
  return map;
}

const securityFlagMap = loadSecurityFlagMap();

function flagsFromImpl(nameTs: string): string[] {
  const dir = rivetImplDir(nameTs);
  if (!existsSync(dir)) {
    return [];
  }
  const found = new Set<string>();
  for (const file of readdirSync(dir)) {
    if (
      !file.endsWith(".ts") ||
      file.endsWith(".test.ts") ||
      file.endsWith(".bench.ts")
    ) {
      continue;
    }
    const text = ts.sys.readFile(join(dir, file)) ?? "";
    for (const match of text.matchAll(/SecurityFlags\.([A-Z][A-Z0-9_]*)/g)) {
      const value = securityFlagMap[match[1]];
      if (value) {
        found.add(value);
      }
    }
  }
  return [...found].sort();
}

function mergeFlags(...lists: (readonly string[] | undefined)[]): string[] {
  const found = new Set<string>();
  for (const list of lists) {
    for (const flag of list ?? []) {
      found.add(flag);
    }
  }
  return [...found].sort();
}

function forgedRivetNames(nameTs: string): string[] {
  const text =
    ts.sys.readFile(join(pkgDir, "src/chainmails/chainmails.ts")) ?? "";
  const start = text.indexOf(`${nameTs}(`);
  if (start < 0) {
    return [];
  }
  const others = ["basic", "advanced", "development", "strict"].filter(
    (name) => name !== nameTs,
  );
  let end = text.length;
  for (const name of others) {
    const next = text.indexOf(`${name}(`, start + nameTs.length);
    if (next >= 0 && next < end) {
      end = next;
    }
  }
  return [...text.slice(start, end).matchAll(/Rivets\.(\w+)/g)].map(
    (match) => match[1],
  );
}

function rivetWritesBlocked(nameTs: string): boolean {
  const text = ts.sys.readFile(rivetImplPath(nameTs)) ?? "";
  return /context\.blocked\s*=\s*true/.test(text);
}

function presetWritesBlocked(nameTs: string): boolean {
  return forgedRivetNames(nameTs).some((name) => rivetWritesBlocked(name));
}

function buildRivet(nameTs: string, kind: "rivet" | "preset"): RivetEntry {
  const id =
    kind === "preset" ? `chainmails_${camelToSnake(nameTs)}` : rivetCatalogId(nameTs);
  const row = overlay[id];
  if (!row) {
    throw new Error(`Overlay missing row for ${id}`);
  }

  let summary = "";
  let params: RivetParam[] = [];
  if (kind === "rivet") {
    const parsed = parseFunctionFile(dtsFor(nameTs), nameTs);
    summary = parsed.summary;
    params = parsed.params;
  } else {
    summary =
      nameTs === "basic"
        ? "Preset: sanitize, patterns, role confusion, delimiters, confidence filter"
        : "Preset: advanced injection, encoding, and side-channel rivets plus rate limit";
    params = [
      { name: "max_length", type: "number", default: 8000 },
      { name: "confidence_filter", type: "number", default: 0.6 },
    ];
  }

  if (
    id !== "confidence_filter" &&
    !params.some((param) => param.name === "confidence_filter")
  ) {
    params.push({ name: "confidence_filter", type: "number", default: 0.6 });
  }

  if (row.summary) {
    summary = row.summary;
  }
  if (!summary) {
    summary = `${nameTs} rivet`;
  }

  return {
    id,
    group: row.group,
    name_ts: kind === "preset" ? `Chainmails.${nameTs}` : nameTs,
    name_rs: id,
    summary,
    live: row.live !== false,
    blocks: kind === "preset" ? presetWritesBlocked(nameTs) : rivetWritesBlocked(nameTs),
    params,
    flags:
      kind === "preset"
        ? mergeFlags(...forgedRivetNames(nameTs).map((name) => flagsFromImpl(name)))
        : mergeFlags(flagsFromImpl(nameTs), row.flags),
    examples: row.examples,
  };
}

function siblingTsRoot(): string {
  return join(
    fileURLToPath(new URL(".", import.meta.url)),
    "../../prompt-chainmail-ts",
  );
}

async function loadModelPin(update: boolean): Promise<{
  model_version: string;
  models_repo: string;
  model_sha256: string;
}> {
  const sibling = siblingTsRoot();
  const siblingPin = join(sibling, "classifier-model-version.json");
  const useSibling = update && existsSync(siblingPin);
  if (update && !useSibling) {
    throw new Error(
      "Pin update: sibling prompt-chainmail-ts not found; install @prompt-chainmail/prompt-chainmail@latest from JSR, then re-run docs:generate",
    );
  }

  const pinDir = useSibling ? sibling : pkgDir;
  const manifestFile = useSibling
    ? join(sibling, "src/@shared/classifier/manifest.json")
    : join(pkgDir, "src/@shared/classifier/manifest.json");

  const pin = JSON.parse(
    await readFile(join(pinDir, "classifier-model-version.json"), "utf8"),
  ) as { model_version: string; models_repo: string };
  const manifest = JSON.parse(await readFile(manifestFile, "utf8")) as {
    model_sha256: string;
  };
  return {
    model_version: pin.model_version,
    models_repo: pin.models_repo,
    model_sha256: manifest.model_sha256,
  };
}

const update = process.argv.includes("--update");
const modelPin = await loadModelPin(update);

const rivetKeys = Object.keys(Rivets) as (keyof typeof Rivets)[];
const presetKeys = PRESET_KEYS.filter((key) => key in Chainmails);

const rivets = [
  ...rivetKeys.map((key) => buildRivet(String(key), "rivet")),
  ...presetKeys.map((key) => buildRivet(key, "preset")),
];

const overlayIds = Object.keys(overlay).sort();
const generatedIds = rivets.map((r) => r.id).sort();
const missing = generatedIds.filter((id) => !overlayIds.includes(id));
const extra = overlayIds.filter((id) => !generatedIds.includes(id));
if (missing.length || extra.length) {
  throw new Error(
    `Overlay mismatch. missing=${missing.join(",")} extra=${extra.join(",")}`,
  );
}

const catalog: RivetCatalog = {
  package: "@prompt-chainmail/prompt-chainmail",
  jsr: "https://jsr.io/@prompt-chainmail/prompt-chainmail",
  version: pkg.version,
  model: {
    version: modelPin.model_version,
    sha256: modelPin.model_sha256,
    href: `${modelPin.models_repo.replace(/\/$/, "")}/tree/main/models/${modelPin.model_version}`,
  },
  rivets,
};

const outDir = join(fileURLToPath(new URL(".", import.meta.url)), "../public/docs");
await mkdir(outDir, { recursive: true });
const outFile = join(outDir, "rivets.json");
await writeFile(outFile, `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`Wrote ${outFile} (${rivets.length} rivets, v${pkg.version})`);
