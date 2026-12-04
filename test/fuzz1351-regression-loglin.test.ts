// loglin, loglm, loglmResiduals and loglmAnova of /regression on covering arrays of their options and the input axes
// (1.35.1 P3b continued, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-loglin.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-regression-loglin.json).
import { describe, expect, it } from "vitest";
import { loglin, loglm, loglmAnova, loglmResiduals, type ArrayTable, type LoglinResult } from "../src/entries/regression.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-loglin";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;

const strs = (v: unknown): string[] => [v].flat().map(String);
const tableOf = (v: unknown): ArrayTable => {
  const t = v as In;
  const levels = t.levels as Record<string, unknown>;
  return { counts: nums(t.counts), dim: nums(t.dim), names: strs(t.names), levels: strs(t.names).map((n) => strs(levels[n])) };
};
// the raw options of the case being compared (camelOptions has turned its strings into numbers)
let raw: FuzzCase["opts"] = {};
const control = (): Opts => {
  const o: Opts = {};
  for (const k of ["eps", "iter"]) if (raw[k] !== undefined) o[k] = nums(raw[k])[0];
  if (raw.start !== undefined) o.start = nums(raw.start);
  return o;
};
const fields = (l: LoglinResult): Fields => ({
  lrt: l.lrt, pearson: l.pearson, df: l.df, fit: l.fit, param: l.paramNames.flatMap((n) => l.param[n]!), paramNames: l.paramNames, warnings: l.warnings,
});
const loglmOf = (i: In): ReturnType<typeof loglm> => {
  if (i.frame === undefined) return loglm(i.formula as string, tableOf(i.table), control());
  const f = i.frame as In;
  const o = control();
  if (raw.levels !== undefined) o.levels = { B: strs((raw.levels as In).B) };
  return loglm(i.formula as string, { A: strs(f.A), B: strs(f.B), C: strs(f.C), Freq: nums(f.Freq) }, o);
};

const CALLS: Record<string, FuzzCall> = {
  loglin: { call: (i) => fields(loglin(tableOf(i.table), (i.margin as unknown[]).map((m) => nums(m)), control())) },
  loglm: { call: (i) => fields(loglmOf(i)) },
  "residuals.loglm": {
    call: (i) => {
      const o: Opts = raw.type === undefined ? {} : { type: raw.type };
      return { value: loglmResiduals(loglm(i.formula as string, tableOf(i.table)), o), warnings: [] };
    },
  },
  "anova.loglm": {
    call: (i) => {
      const t = tableOf(i.table);
      const a = loglmAnova(loglm("~ A + B + C", t), loglm(i.formula as string, t));
      // R's table by rows: Deviance, df, Delta(Dev), Delta(df), P(> Delta(Dev))
      const values = a.rows.flatMap((_, r) => [a.deviance[r]!, a.df[r]!, a.deltaDeviance[r]!, a.deltaDf[r]!, a.p[r]!]);
      return { values, warnings: a.warnings };
    },
  },
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };
// R's anova.loglm matrix has 0 in the first row's changes (printed blank; rStats.js NaN, "no previous row"): compared
// from the second row, as test/loglin.test.ts
CALLS["anova.loglm"]!.prepareR = (c) => {
  raw = c.opts;
  const v = c.r.value as Fields | undefined;
  if (v === undefined) return c.r;
  const values = nums(v.values).map((x, k) => (k >= 2 && k <= 4 ? Number.NaN : x));
  return { ...c.r, value: { ...v, values } };
};

/** rStats.js's error message of a case ("" when it returns) */
function thrownBy(c: FuzzCase): string {
  raw = c.opts;
  try {
    CALLS[c.fn]!.call(c.input, {});
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;

const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const finite = (v: unknown): boolean => nums(v).every(Number.isFinite);
/** rStats.js's fields of a case (undefined when it throws) */
function js(c: FuzzCase): Fields | undefined {
  raw = c.opts;
  try {
    return CALLS[c.fn]!.call(c.input, {});
  } catch {
    return undefined;
  }
}
const near = (a: number, b: number, tol = 1e-6): boolean => (Number.isNaN(a) && Number.isNaN(b)) || Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), Number.MIN_VALUE);
/**
 * rStats.js is equivariant on a case of the scale axes: its fit of the counts times 1e300 (or 1e-300) is its fit of the
 * counts divided back, with the statistics and the fitted table times the factor
 */
function equivariant(c: FuzzCase): boolean {
  const f = has(c, "scaleHuge") ? 1e300 : 1e-300;
  const a = js(c);
  if (a === undefined) return false;
  const back = (t: unknown): In => ({ ...(t as In), counts: nums((t as In).counts).map((v) => v / f) });
  const input: In = c.input.table !== undefined ? { ...c.input, table: back(c.input.table) }
    : { ...c.input, frame: { ...(c.input.frame as In), Freq: nums((c.input.frame as In).Freq).map((v) => v / f) } };
  const b = (() => { try { return CALLS[c.fn]!.call(input, {}); } catch { return undefined; } })();
  if (b === undefined) return false;
  // (the statistics carry the rounding of the counts: an absolute part of 1e-9 times their total)
  const counts = nums((input.table as In | undefined)?.counts ?? (input.frame as In).Freq).filter(Number.isFinite);
  const total = counts.reduce((x, y) => x + y, 0) * f;
  const close = (x: number, y: number): boolean => near(x, y) || Math.abs(x - y) <= 1e-9 * total;
  const scaled = (k: string, at: (i: number) => boolean = () => true): boolean =>
    nums(a[k]).every((v, i) => (at(i) ? close(v, nums(b[k])[i]! * f) : near(v, nums(b[k])[i]!)));
  if (c.fn === "anova.loglm") return scaled("values", (i) => [0, 2].includes(i % 5));
  return scaled("lrt") && scaled("pearson") && scaled("fit") && nums(a.df)[0] === nums(b.df)[0];
}
const NOT_CONVERGED = "algorithm did not converge";

const KNOWN: KnownFuzz[] = [
  {
    fn: "residuals.loglm",
    when: (c) => (has(c, "na") || has(c, "scaleHuge")) && c.r.error === "NAs are not allowed in subscripted assignments" && thrownBy(c) === "",
    reason: "NEW-reg-15 (r-fails): a table with a missing count, or counts near 1e300 (R's fit overflows to NA): MASS's residuals.loglm stops (\"NAs are not allowed in subscripted assignments\"); rStats.js gives the residuals (NaN with a missing count)",
  },
  {
    fn: "anova.loglm",
    when: (c) => has(c, "scaleHuge") && !finite(rv(c).values) && finite(nums(js(c)?.values).filter((_, k) => k < 2 || k > 4)),
    reason: "NEW-reg-20 (r-inaccurate, D0684's kind): counts near 1e300: R's deviances overflow (NaN); rStats.js's are finite (its fits checked as loglm's)",
  },
  ...(["anova.loglm", "loglm"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => (has(c, "na") || has(c, "scaleHuge")) && c.r.warnings.length === 0 && (js(c)?.warnings as string[] | undefined)?.includes(NOT_CONVERGED) === true,
    reason: "NEW-reg-21 (design): with a missing count (every margin NaN) or counts near 1e300 (the absolute eps 0.1 below their rounding), rStats.js's iterative proportional scaling warns \"algorithm did not converge\"; R's does not (its deviation NA or overflowed)",
  })),
  {
    fn: "loglin",
    when: (c) => has(c, "na") && /the counts must be non-negative numbers/.test(thrownBy(c)),
    reason: "NEW-reg-16 (design, D0401's kind): a missing count in loglin's table is an error; R returns NA for the statistics and the fit (loglm, as R, returns NaN)",
  },
  ...(["loglin", "loglm"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => !finite(rv(c).param) && nums(js(c)?.param).every(Number.isNaN),
    reason: "NEW-reg-18 (design): a fitted value of 0 (a structural or sampling zero) leaves log(fit) without a finite zero-sum parameterisation; rStats.js reports every parameter NaN (R's NA), R some of them -Inf, Inf or NaN",
  })),
  ...(["loglin", "loglm"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => (has(c, "scaleHuge") || has(c, "scaleTiny")) && !(finite(rv(c).lrt) && finite(rv(c).pearson) && finite(rv(c).fit))
      && (equivariant(c) || (has(c, "scaleTiny") && (nums(rv(c).fit).every((v) => v === 0) || nums(rv(c).fit).every((v, i) => near(v, nums(js(c)?.fit)[i]!))))),
    reason: "NEW-reg-20 (r-inaccurate, D0684's kind): counts near 1e300 or 1e-300: R's statistics or fit overflow or underflow (NA, NaN; near 1e-300 R's fit is 0 or its Pearson statistic 0/0); rStats.js's fit is that of the counts divided back by the factor, scaled (checked here near 1e300)",
  })),
  ...(["loglin", "loglm"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => nums((c.input.table as In | undefined)?.dim).every((d) => d === 1) && c.input.table !== undefined,
    reason: "NEW-reg-19 (design): a table with one level in every dimension: R's parameters are the intercept only; rStats.js lists every term with its single parameter 0",
  })),
];

describe("loglin, loglm and its follow-up functions on covering arrays against R (fuzz1351-regression-loglin)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
