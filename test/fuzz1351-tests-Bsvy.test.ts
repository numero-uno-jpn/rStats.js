// survey's svyglm (design svydesign(ids = ~1, weights = ~w, data)) on covering arrays of its options and the input axes
// (1.35.1 P3, the tests area's group B, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Bsvy.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Bsvy.json; experiments/check1351-bsvy-log.md). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { svyglm } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Bsvy";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** The rows complete in y and x1 (R's svyglm drops the others), the design matrix and the weights */
function inputOf(i: Any): { x: number[][]; y: number[]; w: number[] } {
  const y = nums(i.data.y);
  const x1 = nums(i.data.x1);
  const x2 = nums(i.data.x2);
  const w = nums(i.data.w);
  const keep = y.flatMap((t, r) => (Number.isNaN(t) || Number.isNaN(x1[r]!) ? [] : [r]));
  return { x: keep.map((r) => [x1[r]!, x2[r]!]), y: keep.map((r) => y[r]!), w: i.weighted ? keep.map((r) => w[r]!) : keep.map(() => 1) };
}

const CALLS: Record<string, FuzzCall> = {
  svyglm: {
    call: (i, o) => {
      const { x, y, w } = inputOf(i);
      const opts: Any = { weights: w };
      if (o.epsilon !== undefined) opts.epsilon = nums(o.epsilon)[0];
      if (o.maxit !== undefined) opts.maxit = nums(o.maxit)[0];
      const power = i.power === undefined || i.power === null ? undefined : nums(i.power)[0];
      const famGiven = o.familyFamily !== undefined || o["family.family"] !== undefined;
      if (famGiven || i.variance !== "constant" || power !== undefined) {
        const spec: Any = { family: i.family };
        if (i.family === "quasi") spec.variance = i.variance;
        if (power !== undefined && (o.familyLinkPower ?? o["family.link.power"]) !== undefined) spec.link = { power };
        opts.family = famGiven || spec.variance !== undefined || spec.link !== undefined ? spec : undefined;
        if (power !== undefined && (o.linkPower ?? o["link.power"]) !== undefined) opts.link = { power };
      }
      if (opts.family === undefined) delete opts.family;
      const f = svyglm(x, y, opts);
      // (R's design without weights warns when it is made: "No weights or probabilities supplied, assuming equal
      // probability"; rStats.js has no design object, the weights of 1 are given)
      const design = i.weighted ? [] : ["No weights or probabilities supplied, assuming equal probability"];
      return {
        names: f.names, coefficients: f.coefficients, se: f.se, tValue: f.tValue, pValue: f.pValue, vcov: f.vcov.flat(), dfResidual: [f.dfResidual],
        dispersion: [f.dispersion], deviance: [f.deviance], nullDeviance: [f.nullDeviance], converged: f.converged, warnings: [...design, ...(f.warnings ?? [])],
      };
    },
    keepStrings: true,
  },
};

// ---- the checks of the known differences ----
const thrown = (c: FuzzCase): string => {
  try {
    CALLS[c.fn]!.call(c.input, c.opts);
    return "";
  } catch (e) {
    return String(e);
  }
};
/** x1 (the varied covariate) far from 1: beyond 1e±100 */
const farFromOne = (c: FuzzCase): boolean => nums(c.input.data.x1).some((t) => Number.isFinite(t) && t !== 0 && (Math.abs(t) > 1e100 || Math.abs(t) < 1e-100));
const KNOWN: KnownFuzz[] = [
  { fn: "svyglm", when: (c) => /the quasi family is not available in svyglm/.test(thrown(c)), reason: "D0732: the quasi family is not available in svyglm (check: rStats.js's error)" },
  { fn: "svyglm", when: (c) => /^RangeError: link "power" not available for/.test(thrown(c)), reason: "D1264 (NEW-reg-54, design, GlmOptions.link's TSDoc: { power } is quasi's only, as for geeglm): a power link with another family is an error; R's families take any link object (check: rStats.js's error)" },
  { fn: "svyglm", when: (c) => /maximum number of iterations must be > 0/.test(thrown(c)) && nums(c.opts.maxit)[0]! > 0, reason: "D0401's kind (design, as geeglm's): glm's maxit runs its integer part, so a maxit in (0, 1) is an error; R's glm.control takes it (1:maxit runs one iteration) (check: rStats.js's error with a positive maxit)" },
  { fn: "svyglm", when: (c) => /'weights' must be positive and finite/.test(thrown(c)) && nums(c.input.data.w).some((t) => t === 0), reason: "D1315 (NEW-Bsvy-1, deliberate): a sampling weight of 0 (an infinite inverse probability) is an error in svyglm; survey fits without the row but counts it in n (check: rStats.js's error and a weight of 0)" },
  { fn: "svyglm", when: (c) => c.r.warnings.some((w) => /algorithm did not converge|fitted probabilities numerically 0 or 1|fitted rates numerically 0/.test(w)), reason: "D0517: no convergence or separation (R's glm.fit warning): the fits stop at different points, so the working weights and the sandwich differ (check: R's glm.fit warning)" },
  { fn: "svyglm", when: (c) => { const y = nums(c.input.data.y).filter((t) => !Number.isNaN(t)); return y.every((t) => t === y[0]); }, reason: "D0975: a constant response (an exact fit): the variances are rounding residue, R's t Inf or NaN, rStats.js's finite (check: y constant)" },
  { fn: "svyglm", when: (c) => [...nums(c.input.data.x1), ...nums(c.input.data.y)].some(Number.isNaN), reason: "D1315 (NEW-Bsvy-2, design, to decide): rows with a missing value: svyglm takes the complete rows (the test passes those), n their number; survey's design keeps every row in its n (n / (n - 1) of the variance), so its standard errors are sqrt(N (n - 1) / ((N - 1) n)) times rStats.js's, sqrt((n^2 - 1) / n^2) with one row missing (slightly smaller; checked on case 357: 0.997775) (check: a missing x1 or y)" },
  { fn: "svyglm", when: farFromOne, reason: "D0733: a covariate near 1e±300: R's variances are out of range (standard errors NA, t Inf or NaN); rStats.js gives them from the fit on the columns divided by powers of 2 (check: x1 beyond 1e±100)" },
];

describe("fuzz1351-tests-Bsvy: svyglm on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
