// sandwich's vcovHC and vcovCL, lmtest's coeftest and coefci of lm and glm fits on covering arrays of their options and
// the input axes (1.35.1 P3, the tests area's group B, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Bsw.R, the
// arrays briefs/check-1.35.1/arrays/fuzz1351-tests-Bsw.json; experiments/check1351-bsw-log.md). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { glm } from "../src/models/glm.js";
import { lm } from "../src/models/lm.js";
import { coefci, coeftest, vcovCL, vcovHC } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Bsw";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** The data of a case (y, x1 with NA as null so that the fit drops the row as R's) */
function dataOf(i: Any): Any {
  const d = i.data;
  const na = (v: number[]): (number | null)[] => v.map((t) => (Number.isNaN(t) ? null : t));
  return { y: na(nums(d.y)), x1: na(nums(d.x1)), x2: nums(d.x2), w: nums(d.w), cl: [d.cl].flat() as string[], cl2: [d.cl2].flat() as string[], om: nums(d.om) };
}
const fitOf = (i: Any, d: Any): Any => {
  const o = i.weighted ? { weights: "w" } : {};
  return i.model === "lm" ? lm("y ~ x1 + x2", d, o) : glm("y ~ x1 + x2", d, { family: i.model, ...o });
};
/** R's warnings come from the whole call: the start glm fit's first (each once); rStats.js's lm carries its summary's */
const withFit = (fit: Any, w: readonly string[]): string[] => [...new Set([...(fit.family === undefined ? [] : fit.warnings), ...w])];
const booleans = (o: Any, keys: string[]): Any => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, [o[k]].flat()[0] === true || [o[k]].flat()[0] === "TRUE"]));
const num1 = (v: unknown): number => nums(v)[0]!;
/** The rows the fit used (complete y and x1), for omega given per row used */
const usedRows = (d: Any): number[] => d.y.flatMap((t: number | null, r: number) => (t === null || d.x1[r] === null ? [] : [r]));
const matOut = (fit: Any, v: Any): Any => ({ value: v.vcov.flat(), names: v.names, warnings: withFit(fit, v.warnings) });

const CALLS: Record<string, FuzzCall> = {
  vcovHC: {
    call: (i, o) => {
      const d = dataOf(i);
      const f = fitOf(i, d);
      const opts: Any = { ...booleans(o, ["sandwich"]) };
      if (o.type !== undefined) opts.type = [o.type].flat()[0];
      if (o.omega !== undefined) opts.omega = usedRows(d).map((r) => d.om[r]);
      return matOut(f, vcovHC(f, opts));
    },
    keepStrings: true,
  },
  vcovCL: {
    call: (i, o) => {
      const d = dataOf(i);
      const f = fitOf(i, d);
      const opts: Any = { ...booleans(o, ["cadjust", "multi0", "fix", "sandwich"]) };
      if (o.type !== undefined) opts.type = [o.type].flat()[0];
      if (o.cluster !== undefined) opts.cluster = [o.cluster].flat().length === 2 ? [d.cl, d.cl2] : d.cl;
      return matOut(f, vcovCL(f, opts));
    },
    keepStrings: true,
  },
  coeftest: {
    call: (i, o) => {
      const d = dataOf(i);
      const f = fitOf(i, d);
      const opts: Any = {};
      if (o.df !== undefined) opts.df = num1(o.df);
      if (o.vcov !== undefined) opts.vcov = vcovHC(f, { type: "HC0" });
      const t = coeftest(f, opts);
      return { estimate: t.estimate, stdError: t.stdError, statistic: t.statistic, pValue: t.pValue, names: t.names, df: [t.df], method: t.method, warnings: withFit(f, t.warnings) };
    },
    keepStrings: true,
  },
  coefci: {
    call: (i, o) => {
      const d = dataOf(i);
      const f = fitOf(i, d);
      const opts: Any = {};
      if (o.df !== undefined) opts.df = num1(o.df);
      if (o.level !== undefined) opts.level = num1(o.level);
      if (o.vcov !== undefined) opts.vcov = vcovHC(f, { type: "HC0" });
      // R's 1-based indices (truncated) as 0-based; R's 0 and (0, 1) select none
      if (o.parm !== undefined) {
        const p = [o.parm].flat();
        opts.parm = typeof p[0] === "string" ? p : nums(p).flatMap((t) => (Math.trunc(t) >= 1 ? [Math.trunc(t) - 1] : []));
      }
      const c = coefci(f, opts);
      return { lower: c.lower, upper: c.upper, names: c.names, colNames: c.colNames, warnings: withFit(f, c.warnings) };
    },
    keepStrings: true,
  },
};

// ---- the checks of the known differences ----
const finite = (v: unknown): number[] => nums(v).filter((t) => !Number.isNaN(t));
const constant = (v: readonly number[]): boolean => v.length > 0 && v.every((t) => t === v[0]);
/** The variable the axes were applied to: lm's response, a glm's covariate x1 */
const axisVar = (c: FuzzCase): number[] => finite(c.input.model === "lm" ? c.input.data.y : c.input.data.x1);
/** Data far from 1 (D0524): a value of the varied variable beyond 1e±100 */
const farFromOne = (c: FuzzCase): boolean => axisVar(c).some((t) => t !== 0 && (Math.abs(t) > 1e100 || Math.abs(t) < 1e-100));
const jsOf = (c: FuzzCase): Any => CALLS[c.fn]!.call(c.input, c.opts);
const safe = (g: (c: FuzzCase) => boolean) => (c: FuzzCase): boolean => {
  try {
    return g(c);
  } catch {
    return false;
  }
};
const opt = (c: FuzzCase, k: string): Any => (c.opts[k] === undefined ? undefined : [c.opts[k]].flat()[0]);
const glmOrWeighted = (c: FuzzCase): boolean => c.input.model !== "lm" || c.input.weighted === true;
/** lm on an exact fit: rStats.js's residual sum of squares at rounding level (or a constant response) */
const exactLm = (c: FuzzCase): boolean => {
  if (c.input.model !== "lm") return false;
  const y = axisVar(c);
  const f = fitOf(c.input, dataOf(c.input));
  return constant(y) || f.rss <= 1e-24 * y.reduce((a, t) => a + t * t, 0);
};
const SEPARATION = /fitted probabilities numerically 0 or 1|algorithm did not converge|fitted rates numerically 0/;
/** rStats.js's warnings beyond R's are only its separation warning (D0104), the rest equal */
const onlySeparationWarning = (c: FuzzCase): boolean => {
  const w = (jsOf(c).warnings ?? []) as string[];
  const extra = w.filter((m) => !c.r.warnings.includes(m));
  return extra.length > 0 && extra.every((m) => /still changing at convergence/.test(m)) && c.r.warnings.every((m) => w.includes(m));
};
/** rStats.js's error message, if it throws */
const thrown = (c: FuzzCase): string => {
  try {
    jsOf(c);
    return "";
  } catch (e) {
    return String(e);
  }
};

/** A glm on a covariate of 1e8 plus a few units: an ill-conditioned model matrix (condition number about 1e16) */
const offsetIll = (c: FuzzCase): boolean => {
  if (c.input.model === "lm") return false;
  const v = axisVar(c);
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  return !constant(v) && Math.sqrt(v.reduce((a, t) => a + (t - m) ** 2, 0) / v.length) < 1e-5 * Math.abs(m);
};

const CHECKS: Record<string, KnownFuzz["when"]> = {
  far: farFromOne,
  exact: exactLm,
  separation: (c) => c.input.model !== "lm" && c.r.warnings.some((w) => SEPARATION.test(w)),
  separationWarning: onlySeparationWarning,
  ill: offsetIll,
  const: (c) => opt(c, "type") === "const" && glmOrWeighted(c),
  clusterHC23: (c) => ["HC2", "HC3"].includes(opt(c, "type")) && c.opts.cluster !== undefined && glmOrWeighted(c),
};
const REASONS: Record<string, string> = {
  far: "D0524: data far from 1 (the varied variable beyond 1e±100): rStats.js forms the sandwich in units of powers of 2 and takes the standard errors from its scaled form; R's overflow or underflow on the way (Infinity, 0, NaN, \"infinite or missing values\", a wrong rank) (check: a value of the varied variable beyond 1e±100)",
  exact: "D0975: an exact lm fit (a constant response, or the residual sum of squares at rounding level): the variances are rounding residue (statistics of 1e15 or Infinity) (check: rStats.js's rss at rounding level or y constant)",
  separation: "D0517: separation or no convergence (R's glm.fit warning): the estimates are where the iterations stopped, so the working weights and the covariances differ (check: R's glm.fit warning)",
  separationWarning: "D0104: separated data: rStats.js warns that the linear predictor was still changing at convergence; R converges without that warning (check: rStats.js's extra warning is only that one)",
  ill: "D0529: a glm on a covariate of 1e8 plus a few units (its spread below 1e-5 of its size): the model matrix's condition number is about 1e16 and the values carry the rounding of each fit's QR (both inexact) (check: the spread of x1)",
  const: "D0520: type const is the model-based covariance of the fit (R's vcov(fit)); sandwich's const is that only for an unweighted lm (check: const with a glm or weights)",
  clusterHC23: "D0525: clustered HC2 and HC3 use the symmetric adjustment; sandwich transposes it for a weighted lm and every glm (singular blocks: rStats.js's error) (check: HC2 or HC3 with clusters given, a glm or weights)",
};
/** The known differences that show for each function (a check that matches no differing case would be stale) */
const USES: Record<string, string[]> = {
  vcovHC: ["far", "separation", "ill", "const"],
  vcovCL: ["far", "separation", "separationWarning", "ill", "clusterHC23"],
  coeftest: ["far", "exact", "separation"],
  coefci: ["far", "separation", "ill"],
};
const KNOWN: KnownFuzz[] = Object.entries(USES).flatMap(([fn, names]) => names.map((k) => ({ fn, when: safe(CHECKS[k]!), reason: REASONS[k]! })));

describe("fuzz1351-tests-Bsw: robust covariances and coefficient tests on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
