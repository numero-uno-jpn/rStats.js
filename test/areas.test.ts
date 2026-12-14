// The list of areas (distributions, tests, ..., emmeans) is written by hand in several places. This checks that they
// agree: scripts/areas.mjs (used by scripts/bundle.mjs and scripts/size.mjs), src/entries/, the package's subpath
// exports, src/index.ts (the main entry point), src/api-reference.ts (the API reference), and that the README (both
// languages) and llms.txt name every area. A new area that is missing from one of them fails here.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (f: string): string => readFileSync(`${root}/${f}`, "utf8");
const sorted = (a: readonly string[]): string[] => [...a].sort();
const { AREAS, MAIN_AREAS } = (await import(`${root}/scripts/areas.mjs`)) as { AREAS: string[]; MAIN_AREAS: string[] };

const entryFiles = readdirSync(`${root}/src/entries`).filter((f) => f.endsWith(".ts")).map((f) => f.replace(/\.ts$/, ""));
const reexports = (file: string): string[] =>
  [...read(file).matchAll(/^export \* from "\.\/entries\/([A-Za-z]+)\.js";/gm)].map((m) => m[1]!);

describe("the areas", () => {
  it("are the files of src/entries/", () => {
    expect(sorted(entryFiles)).toEqual(sorted(AREAS));
    expect(new Set(AREAS).size).toBe(AREAS.length);
  });

  it("are the subpath exports of package.json (each pointing at dist/entries/<area>)", () => {
    const pkg = JSON.parse(read("package.json")) as { exports: Record<string, { types: string; import: string; default: string } | string> };
    const subpaths = Object.keys(pkg.exports)
      .filter((k) => k !== "." && k !== "./package.json" && k !== "./ui-metadata")
      .map((k) => k.slice(2));
    expect(sorted(subpaths)).toEqual(sorted(AREAS));
    expect(pkg.exports["./ui-metadata"]).toBe("./dist/ui-api-metadata.json");
    for (const a of AREAS) {
      expect(pkg.exports[`./${a}`]).toEqual({
        types: `./dist/entries/${a}.d.ts`,
        import: `./dist/entries/${a}.js`,
        default: `./dist/entries/${a}.js`,
      });
    }
  });

  it("are split between the main entry point and the subpath-only areas as src/index.ts says", () => {
    expect(sorted(reexports("src/index.ts"))).toEqual(sorted(MAIN_AREAS));
    for (const a of MAIN_AREAS) expect(AREAS).toContain(a);
  });

  it("are all in the API reference (src/api-reference.ts: the main entry point and the other areas)", () => {
    const apiReference = reexports("src/api-reference.ts");
    expect(read("src/api-reference.ts")).toContain('export * from "./index.js";');
    expect(sorted(apiReference)).toEqual(sorted(AREAS.filter((a) => !MAIN_AREAS.includes(a))));
  });

  it("are named in the README (English and Japanese) and in llms.txt", () => {
    for (const file of ["README.md", "README.ja.md", "llms.txt"]) {
      const text = read(file);
      for (const a of AREAS) {
        expect(text.includes(`\`/${a}\``) || text.includes(`rstats/${a}`), `${file} does not name the area ${a}`).toBe(true);
      }
    }
  });
});
