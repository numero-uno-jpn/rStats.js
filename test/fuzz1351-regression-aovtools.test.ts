// alias, dummyCoef, line, modelTables, proj, replications and seContrast of /regression on covering arrays of their
// options and the input axes (1.35.1 P3b continued, p3h, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-regression-aovtools.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-regression-aovtools.json).
import { describe, expect, it } from "vitest";
import { alias, dummyCoef, line, modelTables, proj, replications, seContrast, type NamedMatrix } from "../src/entries/regression.js";
import { lm, type LmFormulaResult } from "../src/models/lm.js";
import { aov } from "../src/htest/aov.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-aovtools";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;

// the raw options of the case being compared (camelOptions has turned its strings into numbers)
let raw: FuzzCase["opts"] = {};
const strs = (v: unknown): string[] => [v].flat().map(String);
const frameOf = (i: In): Record<string, (number | string)[]> => {
  const d = i.data as In;
  return { y: nums(d.y), A: strs(d.A), B: strs(d.B), x: nums(d.x), x2: nums(d.x2) };
};
const bool = (v: unknown): boolean | undefined => (v === undefined ? undefined : v === true || v === "TRUE");
const nm = (m: NamedMatrix | undefined): Fields | null => (m === undefined ? null : { rowNames: m.rowNames, colNames: m.colNames, values: m.values.flat() });
const fitOf = (i: In, options: Opts = {}): LmFormulaResult => aov(i.formula as string, frameOf(i), options) as LmFormulaResult;

const CALLS: Record<string, FuzzCall> = {
  alias: {
    call: (i) => {
      const o: Opts = {};
      for (const k of ["complete", "partial"]) if (raw[k] !== undefined) o[k] = bool(raw[k]);
      const a = alias(lm(i.formula as string, frameOf(i)), o);
      return { complete: nm(a.complete), partial: nm(a.partial), warnings: [] };
    },
  },
  "dummy.coef": {
    call: (i) => {
      const d = frameOf(i);
      const contrasts = raw.contrasts === undefined ? undefined : { A: "contr.helmert", B: "contr.sum" } as const;
      const f = lm(i.formula as string, d, contrasts === undefined ? {} : { contrasts });
      const o: Opts = contrasts === undefined ? {} : { contrasts };
      if (raw["use.na"] !== undefined) o.useNa = bool(raw["use.na"]);
      const dc = dummyCoef(f, d, o);
      const terms = Object.keys(dc);
      // (R's dummy.coef gives no warning; lm's own, "essentially perfect fit", is summary.lm's in R)
      return { terms, sizes: terms.map((t) => dc[t]!.values.length), names: terms.flatMap((t) => dc[t]!.names), values: terms.flatMap((t) => dc[t]!.values), warnings: [] };
    },
  },
  line: {
    call: (i) => {
      const l = line(nums(i.x), nums(i.y), raw.iter === undefined ? {} : { iter: nums(raw.iter)[0]! });
      return { coefficients: l.coefficients, fitted: l.fitted, residuals: l.residuals, warnings: [] };
    },
  },
  "model.tables": {
    call: (i) => {
      const o: Opts = {};
      if (raw.type !== undefined) o.type = raw.type;
      if (raw.se !== undefined) o.se = bool(raw.se);
      if (raw.cterms !== undefined) o.cterms = strs(raw.cterms);
      const mt = modelTables(fitOf(i), frameOf(i), o);
      // R's tables: the grand mean first for type "means", then the terms
      const terms = [...(mt.grandMean === undefined ? [] : ["Grand mean"]), ...Object.keys(mt.tables)];
      const value = (t: string): number[] => (t === "Grand mean" ? [mt.grandMean!] : mt.tables[t]!.values);
      const out: Fields = { terms, sizes: terms.map((t) => value(t).length), values: terms.flatMap(value), warnings: mt.warnings };
      if (mt.se !== undefined) Object.assign(out, { seTerms: Object.keys(mt.se), se: Object.values(mt.se) });
      return out;
    },
  },
  proj: {
    call: (i) => {
      const f = fitOf(i, i.weights === undefined ? {} : { weights: nums(i.weights) });
      const o: Opts = {};
      if (raw.onedf !== undefined) o.onedf = bool(raw.onedf);
      if (raw["unweighted.scale"] !== undefined) o.unweightedScale = bool(raw["unweighted.scale"]);
      const p = proj(f, o);
      return { colNames: p.colNames, values: p.values.flat(), df: p.df, warnings: [] };
    },
  },
  replications: {
    call: (i) => {
      const r = replications(i.formula as string, frameOf(i));
      const terms = Object.keys(r.tables);
      if (r.balanced) return { balanced: true, terms, values: terms.map((t) => r.replications![t]!), warnings: r.warnings };
      return { balanced: false, terms, sizes: terms.map((t) => r.tables[t]!.values.length), values: terms.flatMap((t) => r.tables[t]!.values), warnings: r.warnings };
    },
  },
  "se.contrast": {
    call: (i) => {
      const d = frameOf(i);
      const groups = ["a", "b", "c"].map((g) => d.A!.map((v) => v === g));
      const v = seContrast(fitOf(i), groups, raw.coef === undefined ? {} : { coef: nums(raw.coef) });
      return { value: v, warnings: [] };
    },
  },
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };
// R's replications of an unbalanced design is a list that keeps an empty entry for a numeric term (ignored with the
// warning "non-factors ignored: x"); rStats.js lists the factor terms only: compared without the empty entries
CALLS.replications!.prepareR = (c) => {
  raw = c.opts;
  const v = c.r.value as Fields | undefined;
  if (v === undefined || v.balanced === true || v.sizes === undefined) return c.r;
  const sizes = nums(v.sizes);
  return { ...c.r, value: { ...v, terms: strs(v.terms).filter((_, k) => sizes[k]! > 0), sizes: sizes.filter((n) => n > 0) } };
};

const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;
/** the response of a case (line: y; the others: the data's y) */
const yOf = (c: FuzzCase): number[] => nums(c.fn === "line" ? c.input.y : (c.input.data as In).y);
/** rStats.js's fields of a case with the response times f (undefined when it throws) */
function jsScaled(c: FuzzCase, f = 1): Fields | undefined {
  raw = c.opts;
  const input: In = c.fn === "line" ? { ...c.input, y: yOf(c).map((v) => v * f) }
    : { ...c.input, data: { ...(c.input.data as In), y: yOf(c).map((v) => v * f) } };
  try {
    return CALLS[c.fn]!.call(input, {});
  } catch {
    return undefined;
  }
}
/** the numbers of the fields of R's value, and the same fields of rStats.js's */
function pairs(c: FuzzCase, js: Fields | undefined): [number[], number[]] | undefined {
  const v = (CALLS[c.fn]!.prepareR!(c).value ?? {}) as Fields;
  if (js === undefined) return undefined;
  const a: number[] = [], b: number[] = [];
  for (const [k, rv] of Object.entries(v)) {
    if (typeof [rv].flat(Infinity)[0] === "string" && Number.isNaN(Number([rv].flat(Infinity)[0])) && ![rv].flat(Infinity).every((x) => ["NA", "NaN", "Inf", "-Inf"].includes(x as string))) continue;
    if (typeof rv === "boolean" || rv === null) continue;
    const r = nums(rv), j = nums(js[k]);
    if (r.length !== j.length) return undefined;
    a.push(...j);
    b.push(...r);
  }
  return [a, b];
}
/**
 * Every number of rStats.js's result within tol * max|y| of R's (the results are linear in y: their rounding is
 * relative to the response's scale, D0517's comparison), the infinities and NaN alike
 */
function withinData(c: FuzzCase, tol = 1e-10): boolean {
  const scale = Math.max(...yOf(c).filter(Number.isFinite).map(Math.abs));
  const p = pairs(c, jsScaled(c));
  return p !== undefined && p[0].every((v, i) => {
    const r = p[1][i]!;
    return Number.isFinite(r) ? Math.abs(v - r) <= tol * scale : Object.is(v, r) || (Number.isNaN(v) && Number.isNaN(r));
  });
}
/**
 * rStats.js on y near 1e308 is its result on y times 2^-1000 scaled back by 2^1000 (exact powers of 2), each number
 * within 1e-9 of the largest of its field (the projections, effects and coefficients are linear in y)
 */
function equivariant(c: FuzzCase): boolean {
  const a = jsScaled(c), b = jsScaled(c, 2 ** -1000);
  if (a === undefined || b === undefined) return false;
  return Object.keys(b).filter((k) => k !== "warnings" && typeof [b[k]].flat()[0] === "number").every((k) => {
    // (degrees of freedom and sizes do not scale)
    const unscaled = ["df", "sizes"].includes(k);
    const x = nums(a[k]), y = nums(b[k]).map((v) => (unscaled ? v : v * 2 ** 1000));
    const m = Math.max(...y.filter(Number.isFinite).map(Math.abs), 0);
    return x.length === y.length && x.every((v, i) => Math.abs(v - y[i]!) <= 1e-9 * m || (Number.isNaN(v) && Number.isNaN(y[i]!)));
  });
}
/** the response is near 1e300 (or 1e308, the offset 1e8 times 1e300): R's sums of squares overflow */
const nearMax = (c: FuzzCase): boolean => has(c, "scaleHuge");
const ROUNDING = ["dummy.coef", "line", "model.tables", "proj", "se.contrast"];
/** rStats.js's numbers are finite and rounding residue against the response (below 1e-10 max|y|) */
function residue(c: FuzzCase): boolean {
  const scale = Math.max(...yOf(c).filter(Number.isFinite).map(Math.abs));
  const j = jsScaled(c);
  return j !== undefined && Object.entries(j).filter(([k]) => k !== "warnings" && typeof [j[k]].flat()[0] === "number")
    .every(([, v]) => nums(v).every((x) => Number.isFinite(x) && Math.abs(x) <= 1e-10 * scale));
}

const KNOWN: KnownFuzz[] = [
  {
    fn: "line",
    when: (c) => c.r.error === undefined && raw !== undefined && !(Number.isInteger(nums(c.opts.iter)[0]) && nums(c.opts.iter)[0]! >= 1),
    reason: "D0940 (design): line's iter must be a positive integer (an error); R gives median(y) and slope 0 below 1 and truncates a fraction",
  },
  {
    fn: "se.contrast",
    when: (c) => has(c, "na") && c.r.error === "'qr' and 'y' must have the same number of rows" && (() => {
      // rStats.js's value is that of the data without the row of the missing response
      const d = c.input.data as In;
      const keep = nums(d.y).map((v) => !Number.isNaN(v));
      const sub: In = { ...c.input, data: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, [v].flat().filter((_, i) => keep[i])])) };
      raw = c.opts;
      try {
        const a = CALLS["se.contrast"]!.call(c.input, {}).value as number, b = CALLS["se.contrast"]!.call(sub, {}).value as number;
        return Math.abs(a - b) <= 1e-12 * Math.abs(b);
      } catch {
        return false;
      }
    })(),
    reason: "D1260 (NEW-reg-51, r-fails): se.contrast of a fit with a missing response: R's groups over the rows of the data do not match the fit's rows (\"'qr' and 'y' must have the same number of rows\"); rStats.js takes the groups on the fit's rows (checked: its value is that of the data without the row)",
  },
  ...ROUNDING.map((fn): KnownFuzz => ({
    fn,
    when: (c) => nearMax(c) && (c.r.error !== undefined || !nums(Object.values((c.r.value ?? {}) as Fields).filter((v) => typeof v !== "boolean")).every(Number.isFinite)) && (equivariant(c) || residue(c)),
    reason: "D1261 (NEW-reg-52, r-inaccurate, D0684's kind): a response near 1e300 or 1e308 (1e8 times 1e300): R's QR and sums of squares overflow (\"NA/NaN/Inf in foreign function call\", NaN, Inf; se.contrast's sigma); rStats.js's results are those of y times 2^-1000 scaled back, or rounding residue of a constant response (checked here)",
  })),
  ...["line", "model.tables", "proj"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => (has(c, "constant") || has(c, "scaleHuge") || has(c, "offset")) && withinData(c),
    reason: "D0517's comparison (D0975's kind): entries whose exact value is 0 or far below the response's scale (a constant response, a saturated cell, y near 1e300) are rounding residue of different sizes in R's QR and rStats.js's; compared relative to max|y| (within 1e-10 of it)",
  })),
];

describe("alias, dummyCoef, line, modelTables, proj, replications and seContrast on covering arrays against R (fuzz1351-regression-aovtools)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
