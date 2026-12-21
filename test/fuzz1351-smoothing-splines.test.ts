// The splines package's functions of /smoothing on covering arrays of their options and the input axes (1.35.1 P2g,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-smoothing-splines.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-smoothing-splines.json): bs, ns, predictBasis, splineDesign, interpSpline,
// periodicSpline, and polySpline, predictSpline, backSpline, splineKnots and splineOrder on R's own spline objects (the
// object of each case is R's, so that each function is compared on its own). The comparison is normwise
// (FuzzCall.normTol: each field within 1e-10 of its largest absolute value).
import { describe, expect, it } from "vitest";
import {
  backSpline, bs, interpSpline, ns, periodicSpline, polySpline, predictBasis, predictSpline, splineDesign, splineKnots, splineOrder,
  type SplineBasis, type SplineObject,
} from "../src/entries/smoothing.js";
import { checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-smoothing-splines";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;
const TOL = 1e-10;

/** The options of bs and ns as rStats.js's (R's Boundary.knots) */
function basisOptions(o: Record<string, unknown>, c: FuzzCase["opts"]): Opts {
  const { BoundaryKnots: _b, ...rest } = o as Record<string, unknown>;
  void _b;
  const out: Opts = { ...rest };
  if (c["Boundary.knots"] !== undefined) out.boundaryKnots = nums(c["Boundary.knots"]);
  if (c.knots !== undefined) out.knots = nums(c.knots);
  return out;
}
const basisFields = (b: SplineBasis): Fields => ({
  basis: b.basis.flat(), ncol: b.basis[0]?.length ?? 0, knots: b.knots, "Boundary.knots": b.boundaryKnots, warnings: b.warnings,
});
/** A spline object's fields as R's record */
function objectFields(s: SplineObject): Fields {
  const coef = s.coefficients as number[] | number[][];
  const matrix = Array.isArray(coef[0]);
  const out: Fields = { kind: s.kind, knots: s.knots, coefficients: (coef as unknown[]).flat(), ncoef: matrix ? (coef[0] as number[]).length : 1 };
  if ("order" in s && s.order !== undefined) out.order = s.order;
  if (s.period !== undefined) out.period = s.period;
  return { ...out, warnings: [] };
}
/** R's spline object of a case's input */
function objectOf(i: In): SplineObject {
  const kind = String(i.kind) as SplineObject["kind"];
  const knots = nums(i.knots), coef = nums(i.coefficients), ncoef = nums(i.ncoef)[0]!;
  const period = i.period === undefined ? {} : { period: nums(i.period)[0]! };
  if (kind === "nbSpline" || kind === "pbSpline") return { kind, knots, coefficients: coef, order: nums(i.order)[0]!, ...period };
  return { kind, knots, coefficients: rows(coef, coef.length / ncoef), ...period } as SplineObject;
}

// the raw options of the case being compared
let raw: FuzzCase["opts"] = {};
const CALLS: Record<string, FuzzCall> = {
  bs: { call: (i, o) => basisFields(bs(nums(i.x), basisOptions(o, raw))), normTol: TOL },
  ns: { call: (i, o) => basisFields(ns(nums(i.x), basisOptions(o, raw))), normTol: TOL },
  "predict.basis": {
    call: (i) => {
      // R's record has the warnings of the fit and of the prediction (one run())
      const fit = i.kind === "ns" ? ns(nums(i.x), { df: 4 }) : bs(nums(i.x), { df: 5 });
      const f = basisFields(predictBasis(fit, nums(i.newx)));
      return { ...f, warnings: [...new Set([...fit.warnings, ...(f.warnings as string[])])] };
    },
    normTol: TOL,
  },
  splineDesign: {
    call: (i, o) => {
      const m = splineDesign(nums(i.knots), nums(i.x), { ...(o as Opts), ...(raw.derivs === undefined ? {} : { derivs: nums(raw.derivs) }) });
      return { m: m.flat(), ncol: m[0]?.length ?? 0, warnings: [] };
    },
    normTol: TOL,
  },
  interpSpline: { call: (i, o) => objectFields(interpSpline(nums(i.x), nums(i.y), o as Opts)), normTol: TOL },
  periodicSpline: { call: (i, o) => objectFields(periodicSpline(nums(i.x), nums(i.y), o as Opts)), normTol: TOL },
  polySpline: { call: (i) => objectFields(polySpline(objectOf(i))), normTol: TOL },
  "predict.spline": {
    call: (i, o) => {
      // the record's options also name the object's kind, order and period (for the coverage count): only deriv is one
      const p = predictSpline(objectOf(i), nums(i.x), o.deriv === undefined ? {} : { deriv: o.deriv } as Opts);
      return { x: p.x, y: p.y, warnings: [] };
    },
    normTol: TOL,
  },
  backSpline: { call: (i) => objectFields(backSpline(objectOf(i))), normTol: TOL },
  splineKnots: { call: (i) => ({ knots: splineKnots(objectOf(i)), warnings: [] }), normTol: TOL },
  splineOrder: { call: (i) => ({ order: splineOrder(objectOf(i)), warnings: [] }), normTol: TOL },
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };

/** rStats.js's fields of a case (undefined when it throws) */
function js(c: FuzzCase): Fields | undefined {
  raw = c.opts;
  try {
    return CALLS[c.fn]!.call(c.input, Object.fromEntries(Object.entries(c.opts).map(([k, v]) => [k.replace(/\.(\w)/g, (_, a: string) => a.toUpperCase()), v]))) as Fields;
  } catch {
    return undefined;
  }
}
function thrownBy(c: FuzzCase): string {
  raw = c.opts;
  try {
    CALLS[c.fn]!.call(c.input, Object.fromEntries(Object.entries(c.opts).map(([k, v]) => [k.replace(/\.(\w)/g, (_, a: string) => a.toUpperCase()), v])));
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;
const scaled = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny");
const rNonFinite = (c: FuzzCase): boolean => /"(NA|NaN|-?Inf)"/.test(JSON.stringify(c.r.value ?? {}));
/** A case of a basis function with its data (x, newx, knots, boundary knots) divided by the scale of its axis */
function unscaled(c: FuzzCase): FuzzCase {
  const f = has(c, "scaleHuge") ? 1e-300 : 1e300;
  const sc = (v: unknown): unknown => (v === undefined ? v : nums(v).map((x) => String(x * f)));
  const input = { ...c.input, x: sc(c.input.x), ...(c.input.newx === undefined ? {} : { newx: sc(c.input.newx) }), ...(c.input.knots === undefined ? {} : { knots: sc(c.input.knots) }) };
  const opts = { ...c.opts, ...(c.opts.knots === undefined ? {} : { knots: sc(c.opts.knots) }), ...(c.opts["Boundary.knots"] === undefined ? {} : { "Boundary.knots": sc(c.opts["Boundary.knots"]) }) };
  return { ...c, input, opts };
}
/** rStats.js's basis at the scaled data equals its basis at the unscaled data (to 1e-10 normwise) */
function scaleInvariant(c: FuzzCase): boolean {
  const a = js(c), b = js(unscaled(c));
  if (a === undefined || b === undefined) return false;
  const f = c.fn === "splineDesign" ? "m" : "basis";
  const x = nums(a[f]), y = nums(b[f]);
  const scale = Math.max(0, ...y.filter(Number.isFinite).map(Math.abs));
  return x.length === y.length && x.every((v, i) => (Number.isNaN(v) && Number.isNaN(y[i]!)) || Math.abs(v - y[i]!) <= 1e-10 * scale);
}

/** backSpline of a back spline (a polySpline) returns the spline through the original points: its knots and values are the given spline's values and knots */
function backOfBack(c: FuzzCase): boolean {
  if (c.opts.kind !== "polySpline" || !/^no applicable method for 'backSpline' applied to an object of class "c\('polySpline'/.test(c.r.error ?? "")) return false;
  try {
    const s = objectOf(c.input) as { knots: number[]; coefficients: number[][] };
    const b = backSpline(s as SplineObject);
    const v = s.coefficients.map((r) => r[0]!);
    return b.knots.length === v.length && b.knots.every((k, i) => Math.abs(k - v[i]!) <= 1e-12 * Math.abs(v[i]!)) &&
      b.coefficients.every((r, i) => Math.abs(r[0]! - s.knots[i]!) <= 1e-12 * Math.abs(s.knots[i]!));
  } catch {
    return false;
  }
}

const KNOWN: KnownFuzz[] = [
  {
    fn: "backSpline",
    when: backOfBack,
    reason: "D1225 (NEW-smooth-20, design): backSpline of a back spline (a polySpline of increasing values): R has no method (\"no applicable method for 'backSpline' applied to an object of class c('polySpline', 'spline')\"); rStats.js inverts it as any monotone spline in polynomial form, the spline through the original points (its knots and values those of the interpolating spline)",
  },
  ...(["bs", "ns", "predict.basis"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => scaled(c) && js(c) !== undefined && (scaleInvariant(c) || rNonFinite(c) || has(c, "offset") || /NA\/NaN\/Inf in foreign function call|non-finite knots/.test(c.r.error ?? "")),
    reason: "D1222 (NEW-smooth-13, r-fails, D0684's kind): data near 1e300 or 1e-300: R's bases overflow or underflow (\"NA/NaN/Inf in foreign function call\", \"non-finite knots\", NaN, or bases far from those of the unscaled data); rStats.js's basis is that of the data divided by the scale",
  })),
  ...(["interpSpline", "polySpline", "predict.spline"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => scaled(c) && (/NA\/NaN\/Inf in foreign function call|C stack usage +\d+ is too close to the limit|system is exactly singular|non-finite|to Inf unless/.test(c.r.error ?? "") || rNonFinite(c)) && js(c) !== undefined,
    reason: "D1222 (NEW-smooth-13, r-fails, D0684's kind, D0937 at 1e8): x near 1e300 or 1e-300: R's interpolating splines overflow or underflow (\"C stack usage ... is too close to the limit\", \"system is exactly singular\", NaN coefficients); rStats.js fits",
  })),
  ...(["bs", "ns", "predict.basis", "splineDesign"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "constant") || has(c, "single") || /the knots are all equal/.test(thrownBy(c)),
    reason: "D1226 (NEW-smooth-9, design, D0997): a constant x (all quantile knots on the boundary knots): R places them there with its warnings (\"all interior knots match left boundary knot\", \"'df' was too small; have used 4\") and a basis of its own; rStats.js's basis is (1, 0, ..., 0) per row, its ns stops (\"all interior knots match left boundary knot\"), and splineDesign stops on equal knots (D0997)",
  })),
  {
    fn: "ns",
    when: (c) => /the interior knots must lie within the boundary knots/.test(thrownBy(c)) && c.r.error === undefined,
    reason: "D1226 (NEW-smooth-11, design): ns stops where an interior knot is outside the boundary knots (its TSDoc: a clear error); R returns a basis there (or stops with \"NA/NaN/Inf in foreign function call\")",
  },
  {
    fn: "backSpline",
    when: (c) => {
      // a decreasing spline: its values at the knots fall
      const v = polySpline(objectOf(c.input)).coefficients.map((r) => r[0]!);
      return js(c) !== undefined && v.every((t, k) => k === 0 || t < v[k - 1]!);
    },
    reason: "D0938 (r-bug; was UNRESOLVED-smooth-3): backSpline of a decreasing spline (here 100, 9.153, 7.493, 4.541 at x 95.367432 .. 95.367436 after the scaling by 2^-20): R's result is garbage, an NA row first and the x values paired with the knots in reverse; rStats.js inverts it through y -> -y (its last row the end value with NaN, as for an increasing spline)",
  },
  {
    fn: "predict.spline",
    when: (c) => !Number.isInteger(Number(c.opts.deriv ?? 0)) && /'deriv' must be between 0 and 3/.test(thrownBy(c)),
    reason: "D0401 (NEW-smooth-12, D0401): a fractional deriv is an error; R truncates it (0.5 as 0)",
  },
  ...(["splineDesign", "periodicSpline", "polySpline", "bs"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "na") && (/missing values/.test(thrownBy(c)) || rNonFinite(c) || c.r.error !== undefined),
    reason: "D1227 (NEW-smooth-10, design): a missing value in the data of an interpolating spline or splineDesign is an error (\"missing values in object\", \"missing values in 'knots' or 'x'\"); R fits it with NA coefficients (periodicSpline) or NA rows, and its spline objects with NA give 0 or NA coefficients where rStats.js has NaN",
  })),
];

describe("the splines on covering arrays against R (fuzz1351-smoothing-splines)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
