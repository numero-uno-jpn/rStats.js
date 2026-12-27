// A number, string or boolean where the options object belongs is a TypeError, and a callback of Array.prototype.map is
// let through (1.49.2). The table is the one scripts/option-keys.mjs makes from the types: every exported function with
// an options object, at every such position.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import * as indexEntry from "../src/index.js";
import * as distributionsEntry from "../src/entries/distributions.js";
import * as testsEntry from "../src/entries/tests.js";
import * as linalgEntry from "../src/entries/linalg.js";
import * as descriptiveEntry from "../src/entries/descriptive.js";
import * as numericsEntry from "../src/entries/numerics.js";
import * as specialEntry from "../src/entries/special.js";
import * as mixedEntry from "../src/entries/mixed.js";
import * as regressionEntry from "../src/entries/regression.js";
import * as multivariateEntry from "../src/entries/multivariate.js";
import * as timeseriesEntry from "../src/entries/timeseries.js";
import * as smoothingEntry from "../src/entries/smoothing.js";
import * as causalEntry from "../src/entries/causal.js";
import * as plotEntry from "../src/entries/plot.js";
import * as emmeansEntry from "../src/entries/emmeans.js";
import * as ioEntry from "../src/entries/io.js";
import * as formatEntry from "../src/entries/format.js";
import * as localesEntry from "../src/entries/locales.js";
import * as rCodeEntry from "../src/entries/r-code.js";

interface Signature { params: string[]; kinds: string[]; prims: string[][] }
interface Fn { name: string; entries: string[]; byPosition: Record<string, unknown>; signatures: Signature[] }

const root = fileURLToPath(new URL("..", import.meta.url));
const api = Object.assign({}, indexEntry, distributionsEntry, testsEntry, linalgEntry, descriptiveEntry, numericsEntry, specialEntry, mixedEntry, regressionEntry, multivariateEntry, timeseriesEntry, smoothingEntry, causalEntry, plotEntry, emmeansEntry, ioEntry, formatEntry, localesEntry, rCodeEntry) as unknown as Record<string, (...args: unknown[]) => unknown>;
const { mean, pnorm, rnorm, tTest, qt, pAdjust, cor, sd } = indexEntry;
let table: Fn[] = [];

beforeAll(() => {
  const dir = mkdtempSync(join(tmpdir(), "rstats-args-"));
  try {
    const path = join(dir, "table.json");
    const run = spawnSync(process.execPath, [join(root, "scripts/option-keys.mjs"), "--table", path], { cwd: root });
    expect(run.status).toBe(0);
    table = (JSON.parse(readFileSync(path, "utf8")) as { functions: Fn[] }).functions;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 120_000);

/** The functions whose check of the options is written by hand */
const OWN_CHECK = new Set(["lmerAnova", "glmerAnova", "powerRocTest"]);
/** Functions whose optional arguments may also be given by position (optionalArgs) */
const POSITIONAL = new Set(["outer", "propTrendTest", "cohenES", "glmResiduals", "tabulate"]);

/** Refused by the functions' own checks, with messages of their own (option-keys.mjs's REFUSED_BY_ITSELF) */
const OWN_MESSAGE = new Set(["tTest 1 string", "wilcoxTest 1 string", "binomTest 1 string", "resolveText 1 number", "resolveText 1 string", "resolveText 1 boolean"]);

/** Every options position of every function with the primitive types that no signature takes there */
function positions(): { name: string; p: number; refused: string[] }[] {
  const out = [];
  for (const fn of table) {
    if (OWN_CHECK.has(fn.name)) continue;
    for (const key of Object.keys(fn.byPosition)) {
      const p = Number(key);
      if (POSITIONAL.has(fn.name) && p > 0) continue;
      const taken = new Set(fn.signatures.flatMap((s) => s.prims[p] ?? []));
      // (a first argument that is also the data: fft(z))
      if (p === 0 && /^(fft|mvfft|roc|kernapply)$/.test(fn.name)) continue;
      const refused = ["number", "string", "boolean"].filter((k) => !taken.has(k));
      if (refused.length) out.push({ name: fn.name, p, refused });
    }
  }
  return out;
}

const VALUES: Record<string, unknown> = { number: 5, string: "less", boolean: true };

describe("a primitive where the options object belongs", () => {
  it("is a TypeError in every function, at every options position", () => {
    const silent: string[] = [];
    let count = 0;
    for (const { name, p, refused } of positions()) {
      for (const kind of refused) {
        if (OWN_MESSAGE.has(`${name} ${p} ${kind}`)) continue;
        count++;
        const args = [...Array.from({ length: p }, () => undefined), VALUES[kind]];
        try {
          api[name]!(...args);
          silent.push(`${name} ${p} ${kind}: no error`);
        } catch (e) {
          // (lmer and lmerTest's functions refuse what is not an object before the generated check)
          if (e instanceof TypeError && e.message === "options must be an object") continue;
          if (!(e instanceof TypeError) || !e.message.startsWith(`${name}: `) || !e.message.includes(`not the ${kind}`)) {
            silent.push(`${name} ${p} ${kind}: ${(e as Error).message}`);
          }
        }
      }
    }
    expect(silent).toEqual([]);
    expect(count).toBeGreaterThan(1500);
  });

  // 1.49.2 round 2, C11: the array holds the first argument at the index, as in a callback of Array.prototype.map (only
  // the second position can be an index; another number followed by an array is refused, test/fix1492-q2-other)
  it("lets a number followed by an array through, as Array.prototype.map calls", () => {
    const wrong: string[] = [];
    for (const { name, p, refused } of positions()) {
      if (p !== 1 || !refused.includes("number")) continue;
      for (const array of [[1, 2], new Float64Array([1, 2])]) {
        try {
          api[name]!(1, 0, array);
        } catch (e) {
          if ((e as Error).message.includes(`not the number 0`)) wrong.push(`${name} ${p}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it("names the function, a key it has and the callback form", () => {
    const call = (name: string, ...args: unknown[]) => () => api[name]!(...args);
    expect(call("rnorm", 3, 100, 1)).toThrow(
      new TypeError("rnorm: the options must be an object, such as { mean: 100 }, not the number 100. In a callback write (x) => rnorm(x)"),
    );
    expect(call("tTest", [1, 2, 3], [2, 4, 7], "less")).toThrow(
      new TypeError('tTest: the options must be an object, such as { alternative: "less" }, not the string "less"'),
    );
    expect(call("pAdjust", [0.1, 0.2], "BH")).not.toThrow();
    expect(call("cor", [1, 2, 3], [1, 3, 2], "spearman")).toThrow('such as { method: "spearman" }');
    expect(call("tTest", [1, 2, 4], [2, 1, 3], "less")).toThrow('not the string "less"');
    expect(() => Array.from([[1, 2]], mean as (x: number[], i: number) => number)).toThrow("In a callback write (x) => mean(x)");
  });

  it("keeps the callbacks of Array.prototype that work", () => {
    expect([[1, 2], [3, 5]].map(mean as (x: number[]) => number)).toEqual([1.5, 4]);
    expect([0, 1.96].map(pnorm as (x: number) => number)).toEqual([pnorm(0), pnorm(1.96)]);
    expect(Array.from(Float64Array.from([0, 1]).map(pnorm as (x: number) => number))).toEqual([pnorm(0), pnorm(1)]);
    const data = [[1, 2, 3], [2, 2, 8]];
    // (these pass their options on to a function that they call)
    for (const f of [api.IQR!, api.densityPlotData!, sd]) {
      expect(data.map(f as (x: number[]) => unknown)).toEqual(data.map((x) => f(x)));
    }
    expect(rnorm(2)).toHaveLength(2);
    expect(qt(0.975, 5)).toBeCloseTo(2.570581835636315, 12);
    expect(typeof tTest).toBe("function");
    expect(typeof pAdjust).toBe("function");
    expect(typeof cor).toBe("function");
  });
});
