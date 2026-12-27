// A string outside the values of an option's type is an error, not silently another method (1.49.2). Every option of
// every exported function whose type has string literals, from the table that scripts/option-keys.mjs makes.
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
import ownCalls from "./fix1492-args-own-calls.js";

interface Fn { name: string; byPosition: Record<string, { values?: Record<string, unknown[]> }> }

const root = fileURLToPath(new URL("..", import.meta.url));
const api = Object.assign({}, indexEntry, distributionsEntry, testsEntry, linalgEntry, descriptiveEntry, numericsEntry, specialEntry, mixedEntry, regressionEntry, multivariateEntry, timeseriesEntry, smoothingEntry, causalEntry, plotEntry, emmeansEntry, ioEntry, formatEntry, localesEntry, rCodeEntry) as unknown as Record<string, (...args: unknown[]) => unknown>;
let table: Fn[] = [];

beforeAll(() => {
  const dir = mkdtempSync(join(tmpdir(), "rstats-args-"));
  try {
    const path = join(dir, "table.json");
    expect(spawnSync(process.execPath, [join(root, "scripts/option-keys.mjs"), "--table", path], { cwd: root }).status).toBe(0);
    table = (JSON.parse(readFileSync(path, "utf8")) as { functions: Fn[] }).functions;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 120_000);

/** A value of the encoding of the fixtures (calls of rstats-ui) */
function decode(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(decode);
  if (v === null || typeof v !== "object") return v;
  const o = v as Record<string, unknown>;
  if ("$num" in o) return o.$num === "-0" ? -0 : Number(o.$num);
  if ("$undefined" in o) return undefined;
  if ("$typed" in o) return (globalThis as unknown as Record<string, Float64ArrayConstructor>)[o.$typed as string]!.from(o.values as number[]);
  if ("$call" in o) return api[o.$call as string]!(...(o.args as unknown[]).map(decode));
  return Object.fromEntries(Object.entries(o).map(([k, w]) => [k, decode(w)]));
}
const fixtures = JSON.parse(readFileSync(join(root, "test/fixtures/fix1492-args-calls.json"), "utf8")) as Record<string, unknown[]>;

/** Not options: the kind of a spline object (the functions' data), and the only such keys */
const DATA = /^(predictSpline|backSpline|splineKnots|splineOrder) 0 kind$/;
/** Read only for a triangular matrix, and ignored otherwise, as R (test/issue250.test.ts) */
const IGNORED = /^(rcond|kappa) 1 uplo$/;

describe("an unknown string for an option", () => {
  it("is an error in every function that has one", () => {
    const own = ownCalls(api);
    const silent: string[] = [];
    let count = 0;
    for (const fn of table) {
      for (const [p, pos] of Object.entries(fn.byPosition)) {
        for (const [key, values] of Object.entries(pos.values ?? {})) {
          if (!values.some((v) => typeof v === "string")) continue;
          const id = `${fn.name} ${p} ${key}`;
          if (DATA.test(id) || IGNORED.test(id)) continue;
          count++;
          const calls = [
            ...(fixtures[id] === undefined ? [] : [() => fixtures[id]!.map(decode)]),
            ...(own[fn.name] ?? []).map((c) => () => c.map((v) => (typeof v === "function" && v.length === 0 ? (v as () => unknown)() : v))),
            () => [],
          ];
          const refused = calls.some((call) => {
            let args: unknown[];
            try {
              args = call();
            } catch {
              return false;
            }
            while (args.length < Number(p)) args.push(undefined);
            const given = args[Number(p)];
            if (given !== undefined && (typeof given !== "object" || given === null || Array.isArray(given))) return false;
            // a call that fails anyway proves nothing unless the message is about the string
            let valid = true;
            try {
              api[fn.name]!(...args.slice());
            } catch {
              valid = false;
            }
            const options: Record<string, unknown> = { ...(given as object | undefined) };
            const path = key.split(".");
            let at = options;
            for (const k of path.slice(0, -1)) at = at[k] = { ...(at[k] as object | undefined) };
            at[path.at(-1)!] = "banana";
            args[Number(p)] = options;
            try {
              api[fn.name]!(...args);
              return false;
            } catch (e) {
              return valid || /banana|one of|should be/.test((e as Error).message);
            }
          });
          if (!refused) silent.push(id);
        }
      }
    }
    expect(silent).toEqual([]);
    expect(count).toBeGreaterThan(600);
  }, 600_000);

  it("names the function, the option and its values", () => {
    expect(() => api.tTest!([1, 2, 4], [2, 1, 3], { naAction: "banana" })).toThrow(
      'tTest: option \'naAction\' must be one of "fail", "omit", not "banana"',
    );
    expect(() => api.meanAD!([1, 2, 4], { center: "med" })).toThrow(RangeError);
    const m = [[1, 2], [0, 3]];
    expect(() => api.rcond!(m, { triangular: true, uplo: "X" })).toThrow('"U" or "L"');
    expect(() => api.kappa!(m, { triangular: true, method: "direct", uplo: "X" })).toThrow('"U" or "L"');
    // R's partial matching stays
    expect(api.tTest!([1, 2, 4], [2, 1, 3], { alternative: "l" })).toEqual(api.tTest!([1, 2, 4], [2, 1, 3], { alternative: "less" }));
  });
});
