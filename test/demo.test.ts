// The demo's examples (demo/examples.json): demo/examples.R is up to date, every export is
// demonstrated, and each example's JavaScript gives R's numbers (demo/r-results.json, written
// by oracle/demo.R; regenerate with `npm run demo:r`).

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as mixed from "../src/entries/mixed.js";
import * as regression from "../src/entries/regression.js";
import * as multivariate from "../src/entries/multivariate.js";
import * as timeseries from "../src/entries/timeseries.js";
import * as smoothing from "../src/entries/smoothing.js";
import * as causal from "../src/entries/causal.js";
import * as plot from "../src/entries/plot.js";
import * as emm from "../src/entries/emmeans.js";
import * as io from "../src/entries/io.js";
import * as fmt from "../src/entries/format.js";
import * as locales from "../src/entries/locales.js";
import * as rcode from "../src/entries/r-code.js";
import * as lib from "../src/index.js";
// (a plain module of the demo, shared with the page: the options and the load line of the sample datasets)
// @ts-expect-error the demo's JavaScript has no declarations
import { FETCH_TEXT, PAGES_DATASETS, READ_OPTIONS, fetchedName } from "../demo/datasetSource.js";

interface Example {
  id: string;
  tab: "distributions" | "descriptive" | "files" | "datasets" | "special" | "random" | "tests" | "power" | "models" | "survival" | "meta" | "multivariate" | "timeseries" | "smoothing" | "causal" | "linalg" | "numerics" | "plots";
  title: { en: string; ja: string };
  js: string;
  r: string;
  tol?: number;
  /** A sample dataset (an id of datasets/catalog.json): the example is evaluated with its columns as `d` */
  data?: string;
  /** Why the tolerance is looser than 1e-8 (required then, and only then) */
  tolNote?: { en: string; ja: string };
}

const path = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const { examples } = JSON.parse(readFileSync(path("demo/examples.json"), "utf8")) as { examples: Example[] };
/** The code of each example as the cards show it, and the values compared with R (scripts/demo-display.mjs) */
const display = JSON.parse(readFileSync(path("demo/examples-display.json"), "utf8")) as Record<string, { code: string; values: string | null; r?: string }>;
const catalog = (JSON.parse(readFileSync(path("datasets/catalog.json"), "utf8")) as { datasets: { id: string; file: string }[] }).datasets;
const readOptions = READ_OPTIONS as Record<string, Record<string, unknown>>;
const rResults = (JSON.parse(readFileSync(path("demo/r-results.json"), "utf8")) as {
  results: Record<string, string[] | { error: string }>;
}).results;

/** Every export of the areas: src/index.ts and the areas that are not in it (src/entries/mixed.ts) */
const scope: Record<string, unknown> = { ...lib, ...mixed, ...regression, ...multivariate, ...timeseries, ...smoothing, ...causal, ...plot, ...emm, ...io, ...fmt, ...locales, ...rcode };
const names = Object.keys(scope);

/**
 * Exports added since the last release. The public demo loads the released build from jsDelivr, so their examples
 * (with R results from `npm run demo:r`) are added when the next version is tagged; until then they are listed here.
 * A name may stay here only while it is new: it must appear in CHANGELOG.md's Unreleased section and in no released one
 */
const NOT_IN_DEMO_YET: string[] = ["gamesHowellIntervals"];

/**
 * The readers of binary data files: an example card would carry the file in base64 (0.7 to 22 KB), so they are shown
 * on the Data files tab instead (demo/dataFiles.js reads the sample files of demo/samples/; test/io/demoSamples.test.ts
 * reads every one), and compared with haven and readxl in test/io and test/fuzz1351-io-*.test.ts (the user's choice,
 * 2026-12-07)
 */
const ON_FILES_TAB = ["readSas", "readXpt", "readSav", "readPor", "readDta", "asFactor", "readXlsx", "excelSheets"];

/**
 * Exports that have no demo example: they return no value to compare with R's (an example evaluates to numbers).
 * setWarningHandler only sets where R's warnings go; the results' `warnings` are shown by the tests' examples. rCode
 * and ref give R code, not numbers: test/rCode.test.ts compares what that code gives in R
 */
const NO_VALUE = ["setWarningHandler", "rCode", "ref"];
const fns = names.map((n) => scope[n]);

/**
 * Evaluates an example's shown code, then its values (or the code's last expression), as js is evaluated. The load
 * line of a sample dataset fetches its published file: the file of datasets/ is read instead, as the demo's [Run]
 * gives the fetched text to the code (resolveFetches in demo/datasetSource.js)
 */
function runShown(d: { code: string; values: string | null }): number[] {
  // (the value of the last statement, as a console and the demo's [Run] give it: a direct eval in the exports' scope)
  const texts: string[] = [];
  const code = d.code.replace(FETCH_TEXT as RegExp, (_: string, _q: string, url: string) => {
    if (!url.startsWith(PAGES_DATASETS)) throw new Error(`a fetch of ${url}`);
    texts.push(readFileSync(path(`datasets/${url.slice(PAGES_DATASETS.length)}`), "utf8"));
    return fetchedName(texts.length - 1) as string;
  });
  const src = d.values === null ? code : `${code}\n(${d.values});`;
  const vars = texts.map((_, i) => fetchedName(i) as string);
  const v = new Function(...names, ...vars, "__src", "return eval(__src);")(...fns, ...texts, `{\n${src}\n}`) as number | number[] | Float64Array;
  return typeof v === "number" ? [v] : Array.from(v);
}

/** The columns of a sample dataset, read once, as the demo's worker reads them */
const datasets = new Map<string, unknown>();
function dataset(id: string): unknown {
  if (!datasets.has(id)) {
    const entry = catalog.find((x) => x.id === id);
    if (!entry) throw new Error(`no dataset ${id} in datasets/catalog.json`);
    datasets.set(id, (io.readCsv(readFileSync(path(`datasets/${entry.file}`), "utf8"), readOptions[id] ?? {}) as { data: unknown }).data);
  }
  return datasets.get(id);
}

/** Evaluates an example's js with every export in scope (and its dataset's columns as `d`) and flattens the result to numbers */
function run(js: string, data?: string): number[] {
  const v = (data ? new Function(...names, "d", `return (${js});`)(...fns, dataset(data)) : new Function(...names, `return (${js});`)(...fns)) as number | number[] | Float64Array;
  return typeof v === "number" ? [v] : Array.from(v);
}

/** R's number strings (num2str in oracle/_random.R) */
const parseR = (s: string) => ({ Inf: Infinity, "-Inf": -Infinity, NA: NaN, NaN: NaN })[s] ?? Number(s);

describe("demo examples", () => {
  it("demo/examples.R is up to date with demo/examples.json", () => {
    expect(() => execFileSync("node", [path("scripts/demo-examples.mjs"), "--check"], { stdio: "pipe" })).not.toThrow();
  });

  it("demo/examples-display.json is up to date with demo/examples.json", () => {
    expect(() => execFileSync("node", [path("scripts/demo-display.mjs"), "--check"], { stdio: "pipe" })).not.toThrow();
  });

  it("ids are unique and every example has an R result", () => {
    expect(new Set(examples.map((e) => e.id)).size).toBe(examples.length);
    for (const e of examples) expect(Array.isArray(rResults[e.id]), e.id).toBe(true);
  });

  it("every export of the areas appears in some example", () => {
    // Value exports only: skip `export type { ... }` and `type X` entries. src/index.ts re-exports the area
    // modules of src/entries/ except mixed.ts
    const source = readdirSync(path("src/entries"))
      .map((f) => readFileSync(path(`src/entries/${f}`), "utf8"))
      .join("\n");
    const exported = [...source.matchAll(/^export \{([^}]*)\}/gm)]
      .flatMap((m) => m[1]!.split(","))
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith("type "));
    // (an export of several areas, such as setWarningHandler, counts once)
    expect([...new Set(exported)].sort()).toEqual([...names].sort());
    const used = new Set(examples.flatMap((e) => e.js.match(/[A-Za-z_$][\w$]*/g) ?? []));
    expect(exported.filter((n) => !used.has(n) && !NOT_IN_DEMO_YET.includes(n) && !NO_VALUE.includes(n) && !ON_FILES_TAB.includes(n))).toEqual([]);
    // the exceptions are exports, and NOT_IN_DEMO_YET is not a place to park an example that was never written
    for (const n of [...NOT_IN_DEMO_YET, ...NO_VALUE, ...ON_FILES_TAB]) expect(names, n).toContain(n);
    // the Data files tab calls each of the readers it stands in for
    const filesTab = readFileSync(path("demo/dataFiles.js"), "utf8");
    for (const n of ON_FILES_TAB) expect(filesTab, `${n} on the Data files tab`).toMatch(new RegExp(`\\b${n}\\b`));
    const changelog = readFileSync(path("CHANGELOG.md"), "utf8");
    const released = changelog.indexOf("\n## ", changelog.indexOf("## Unreleased") + 1);
    const unreleased = changelog.slice(changelog.indexOf("## Unreleased"), released);
    for (const n of NOT_IN_DEMO_YET) {
      expect(unreleased, `${n} is not new in CHANGELOG.md's Unreleased section`).toMatch(new RegExp(`\\b${n}\\b`));
      expect(changelog.slice(released), `${n} was already released: add its demo example`).not.toMatch(new RegExp(`\\b${n}\\b`));
    }
  });

  it("the examples of the sample datasets name a dataset of the catalog, and their code loads it first", () => {
    for (const e of examples.filter((x) => x.data !== undefined)) {
      const entry = catalog.find((x) => x.id === e.data);
      expect(entry, `${e.id}: dataset ${e.data}`).toBeDefined();
      expect(e.tab, e.id).toBe("datasets");
      const url = JSON.stringify(`${PAGES_DATASETS}${entry!.file}`);
      expect(display[e.id]!.code.split("\n")[0], e.id).toBe(`const d = readCsv(await (await fetch(${url})).text()${e.data === "bank-marketing" ? ', { naStrings: ["NA", "NaN"] }' : ""}).data;`);
      expect(display[e.id]!.r?.split("\n")[0], e.id).toBe(`d <- read.csv(${url}${e.data === "bank-marketing" ? ', na.strings = c("NA", "NaN")' : ""})`);
    }
    // and only they are on the Sample datasets tab
    for (const e of examples.filter((x) => x.tab === "datasets")) expect(e.data, e.id).toBeDefined();
  });

  it("a tolerance looser than 1e-8 has a written reason (tolNote), and only such a tolerance", () => {
    for (const e of examples) {
      const loose = (e.tol ?? 1e-12) > 1e-8;
      expect(Boolean(e.tolNote?.en && e.tolNote?.ja), `${e.id}: tol ${e.tol}`).toBe(loose);
    }
  });

  for (const e of examples) {
    it(`${e.id} matches R`, () => {
      const expected = (rResults[e.id] as string[]).map(parseR);
      const actual = run(e.js, e.data);
      expect(actual.length).toBe(expected.length);
      // the code the card shows gives the same numbers, bit for bit (it is what a reader copies)
      const shown = runShown(display[e.id]!);
      expect(shown.length, `${e.id}: the shown code`).toBe(actual.length);
      shown.forEach((x, i) => expect(Object.is(x, actual[i]) || (Number.isNaN(x) && Number.isNaN(actual[i])), `${e.id}[${i}]: shown ${x} vs js ${actual[i]}`).toBe(true));
      // Random examples must reproduce R's stream to the last bits
      const tol = e.tol ?? (e.tab === "random" ? 1e-15 : 1e-12);
      actual.forEach((a, i) => {
        const r = expected[i]!;
        if (!Number.isFinite(r)) return expect(Object.is(a, r) || (Number.isNaN(a) && Number.isNaN(r)), `${e.id}[${i}]`).toBe(true);
        const err = r === 0 ? Math.abs(a) : Math.abs(a - r) / Math.abs(r);
        expect(err, `${e.id}[${i}]: ${a} vs R ${r}`).toBeLessThanOrEqual(tol);
      });
    });
  }
});
