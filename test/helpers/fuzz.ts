// Random and real-data inputs against R (1.35.0; experiments/check135-fuzz-log.md): each experiment
// experiments/fuzz135-<area>.R draws its inputs from R's generator (or takes R's data sets) and records, per case, the
// function (R's name), the input, the options (R's names; an option left out takes R's default) and R's result
// ({ value, warnings } or { error, warnings }, numbers as "%.17g" strings, "NA", "NaN", "Inf"). The experiments are
// copied to oracle/_fuzz135-<area>.R and kept in test/fixtures/fuzz135.json by oracle/fuzz135.R.
//
// checkFuzz runs the rStats.js call of every case through a table of calls (one per R function) and compares it with
// compareCall (test/helpers/degenerate.ts): the same fields within the tolerance, R's warnings, an error where R has
// one. The cases that differ must be exactly those matched by the known differences, each with its reason (an entry
// of the differences database, CONTRIBUTING design rules 1 and 2); a known difference that matches no differing case
// fails too (the reason no longer holds).
import { readFileSync, writeFileSync } from "node:fs";
import { expect } from "vitest";
import { setWarningHandler } from "../../src/index.js";
import { compareCall, rNumber, type CompareOptions, type Fields, type RCall } from "./degenerate.js";
import { experimentR } from "./experimentFixture.js";

/** One recorded case. */
export interface FuzzCase {
  fn: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  input: Record<string, any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  opts: Record<string, any>;
  r: RCall;
}

/** The rStats.js call of a case and how to compare it. */
export interface FuzzCall {
  call: (input: FuzzCase["input"], opts: Record<string, unknown>) => Fields;
  options?: CompareOptions | ((c: FuzzCase) => CompareOptions);
  /**
   * Fields compared on another scale, the same map applied to R's numbers and to rStats.js's (for a known inaccuracy
   * of R that is bounded on that scale, with the reason in the test).
   */
  map?: Record<string, (v: number) => number>;
}

/** A known difference: the cases it covers and why they differ. */
export interface KnownFuzz {
  fn: string;
  when: (c: FuzzCase) => boolean;
  reason: string;
  /**
   * The difference shows on some platforms only (Node 22's Math functions differ from Node 24's in the last bits, which
   * moves a search on a flat criterion): not reported as stale where it does not show.
   */
  optional?: boolean;
}

/** Numbers of a recorded vector (R's NA and NaN as NaN). */
export const nums = (v: unknown): number[] => (v === null || v === undefined ? [] : [v].flat(Infinity).map(rNumber));

/** A matrix recorded by rows with its number of rows. */
export function rows(v: unknown, nrow: number): number[][] {
  const a = nums(v);
  const ncol = a.length / nrow;
  return Array.from({ length: nrow }, (_, i) => a.slice(i * ncol, (i + 1) * ncol));
}

/** R's option names as rStats.js's ("conf.level" -> "confLevel", "p.adjust.method" -> "pAdjustMethod"). */
export function camelOptions(opts: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(opts)) {
    const name = k.split(".").map((p, i) => (i === 0 ? p : p.charAt(0).toUpperCase() + p.slice(1))).join("");
    out[name] = Array.isArray(v) ? v.map((x) => (typeof x === "string" ? rNumber(x) : x)) : v;
  }
  return out;
}

function mapFields(v: Fields, map: Record<string, (v: number) => number>): Fields {
  const out: Fields = { ...v };
  for (const [k, g] of Object.entries(map)) {
    const x = out[k];
    if (typeof x === "number") out[k] = g(x);
    else if (Array.isArray(x)) out[k] = (x.flat(Infinity) as unknown[]).map((e) => g(Number(e ?? NaN)));
  }
  return out;
}

function mapR(r: RCall, map: Record<string, (v: number) => number>): RCall {
  if (r.value === undefined || r.value === null || typeof r.value !== "object") return r;
  const value = { ...(r.value as Record<string, unknown>) };
  for (const [k, g] of Object.entries(map)) if (k in value) value[k] = nums(value[k]).map(g);
  return { ...r, value };
}

/**
 * The cases of an experiment, from test/fixtures/fuzz135.json; with FUZZ_FROM_EXPERIMENTS=1 from the experiment's own
 * output experiments/<name>.json (while an experiment is written, before oracle/fuzz135.R has put it in the fixture).
 */
export const fuzzCases = (experiment: string): FuzzCase[] =>
  (process.env.FUZZ_FROM_EXPERIMENTS
    ? (JSON.parse(readFileSync(new URL(`../../experiments/${experiment}.json`, import.meta.url), "utf8")) as { cases: FuzzCase[] })
    : (experimentR(experiment) as { cases: FuzzCase[] })
  ).cases;

/** A short label of a case for the failure messages. */
export const label = (c: FuzzCase, i: number): string => `${c.fn}#${i} ${JSON.stringify(c.opts)}`;

/**
 * Compares every case of the experiment with its rStats.js call; the differing cases must be exactly the known ones.
 * Returns the number of cases compared per function (for a check that every function of the table was reached).
 */
export function checkFuzz(experiment: string, calls: Record<string, FuzzCall>, known: readonly KnownFuzz[] = []): Record<string, number> {
  // the oracle runs the copy oracle/_<name>.R: it must be the experiment as written
  const src = (path: string): string => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
  expect(src(`oracle/_${experiment}.R`), `oracle/_${experiment}.R is not a copy of experiments/${experiment}.R`).toBe(src(`experiments/${experiment}.R`));
  setWarningHandler(() => undefined);
  const counts: Record<string, number> = {};
  try {
    const unexpected: string[] = [];
    const used = new Set<KnownFuzz>();
    fuzzCases(experiment).forEach((c, i) => {
      const f = calls[c.fn];
      if (f === undefined) throw new Error(`${experiment}: no rStats.js call for ${c.fn}`);
      counts[c.fn] = (counts[c.fn] ?? 0) + 1;
      const options = typeof f.options === "function" ? f.options(c) : f.options;
      const bad = f.map === undefined
        ? compareCall(c.r, () => f.call(c.input, camelOptions(c.opts)), options)
        : compareCall(mapR(c.r, f.map), () => mapFields(f.call(c.input, camelOptions(c.opts)), f.map!), options);
      if (bad.length === 0) return;
      const k = known.find((x) => x.fn === c.fn && x.when(c));
      if (k === undefined) unexpected.push(`${label(c, i)}: ${bad.join("; ")}`);
      else used.add(k);
    });
    const stale = known.filter((k) => !used.has(k) && k.optional !== true).map((k) => `${k.fn}: ${k.reason}`);
    // FUZZ_DUMP=<dir>: the differing cases of each experiment written out for the triage (<dir>/<experiment>.json)
    if (process.env.FUZZ_DUMP) writeFileSync(`${process.env.FUZZ_DUMP}/${experiment}.json`, JSON.stringify({ unexpected, stale }, null, 1));
    expect(unexpected, "differences from R not listed as known").toEqual([]);
    expect(stale, "known differences that no longer differ").toEqual([]);
  } finally {
    setWarningHandler(null);
  }
  return counts;
}
