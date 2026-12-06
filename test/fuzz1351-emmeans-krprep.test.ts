// pbkrtest's Kenward-Roger quantities of lmer fits (vcovAdj, get_Lb_ddf) and metafor's emmprep on covering arrays of
// their options and the input axes (1.35.1 P3, the emmeans area's functions not yet compared;
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-emmeans-krprep.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-emmeans-krprep.json; experiments/check1351-mkr-log.md). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { lmer, type LmerResult } from "../src/entries/mixed.js";
import { emmeans, emmprep, emmSummary, kenwardRoger } from "../src/entries/emmeans.js";
import { rma } from "../src/entries/tests.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { checkFuzz, nums, onceEach, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-emmeans-krprep";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const FACTORS = new Set(["A", "S", "I", "alloc"]);
/** A recorded data frame (numbers as R's strings, the factors as strings) */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
const crit = (f: LmerResult): number => (f.REML ? f.REMLcrit : f.deviance);

const CALLS: Record<string, FuzzCall> = onceEach({
  vcovAdj: {
    call: (i) => {
      const f = lmer(i.formula, frame(i.data), { REML: i.REML ?? true });
      const kr = kenwardRoger(f);
      const p = f.fixef.length;
      const e = (j: number): number[][] => [Array.from({ length: p }, (_, k) => (k === j ? 1 : 0))];
      return {
        vcovAdj: kr.vcovAdj.flat(), ddf: Array.from({ length: p }, (_, j) => kr.ddf(e(j))),
        ddfAll: kr.ddf(Array.from({ length: p }, (_, j) => e(j)[0]!)), crit: crit(f), theta: f.theta, warnings: kr.warnings,
      };
    },
    options: { skip: ["crit", "theta"] },
  },
  emmprep: {
    call: (i, o: Any) => {
      const data = frame(i.data);
      const fit = rma(data.yi as number[], data.vi as number[], { mods: "~ alloc + x", data });
      const s = emmSummary(emmeans(emmprep(fit, o), "alloc"), i.type === undefined ? {} : { type: i.type });
      return { cols: s.columns, ...s.data, mesg: s.messages, tau2: fit.tau2, warnings: s.warnings };
    },
    options: { skip: ["tau2"] },
    keepStrings: true,
  },
});

// ---- the known differences ----
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes";
const units = (c: FuzzCase): boolean => ["offset", "scaleHuge", "scaleTiny", "pow2"].some((a) => has(c, a));
const jsError = (c: FuzzCase): string => {
  try {
    CALLS[c.fn]!.call(c.input, c.opts);
    return "";
  } catch (e) {
    return String(e);
  }
};
const jsWarnings = (c: FuzzCase): string[] => {
  try {
    return CALLS[c.fn]!.call(c.input, c.opts).warnings as string[];
  } catch {
    return [];
  }
};
/** Only the warnings differ: R's has the given one more */
const onlyRWarning = (c: FuzzCase, re: RegExp): boolean => {
  const js = jsWarnings(c);
  const r = c.r.warnings.filter((w) => !re.test(w));
  return c.r.warnings.length > r.length && JSON.stringify(r) === JSON.stringify(js);
};
const RMA_UNITS = "D1060's kind: the moderator x at 1e300, 1e-300, 2^-20 times or 1e8 plus its values: metafor's rma drops it as redundant or stops (\"Redundant predictors dropped from the model\", then emmprep's \"Cannot use function when some redundant predictors were dropped from the model.\"; \"Model matrix not of full rank. Cannot fit model.\"; \"infinite or missing values in 'x'\"); rStats.js's rma does not depend on the moderators' units";
const SCALE_FAIL = "D1099 (NEW-mixed-1, r-fails): lme4 fails to fit with a covariate at 1e300, 1e-300 or 1e8 + x (\"objective in x0 returns NA\", \"Downdated VtV is not positive definite\"); rStats.js fits";
const CONVERGENCE = "D0542: lme4's convergence warnings (\"convergence code -4 from nloptwrap: NLOPT_ROUNDOFF_LIMITED ...\") are not returned: rStats.js's fit is the exact optimum; the numbers agree";
const KR_UNITS = "D1084's kind: pbkrtest inverts the information of the variance parameters in the units of the data (a generalised inverse where its smallest absolute eigenvalue is at most 1e-10): with x at 1e300 times or 1e8 plus its values its df are another (Inf and 1.02 for rStats.js's 3.11 and 8.28, case 18); rStats.js's do not depend on the units";
const QT_NAN = "R's qt warns \"NaNs produced\" for df at or below 0 (emmprep's df -1 or 0): the limits are NaN in both, rStats.js without the warning";
const RMA_NA = "D1057's kind: a missing yi is an error in rStats.js's rma (\"NA/NaN/Inf in foreign function call (arg 1)\"); metafor leaves the study out with a warning";
const KNOWN: KnownFuzz[] = [
  { fn: "emmprep", when: (c) => units(c) && rError(/redundant predictors were dropped|Model matrix not of full rank|infinite or missing values in 'x'/)(c) && jsError(c) === "", reason: RMA_UNITS },
  { fn: "emmprep", when: (c) => nums(c.opts.df ?? 1)[0]! <= 0 && onlyRWarning(c, /^NaNs produced$/), reason: QT_NAN },
  { fn: "emmprep", when: (c) => has(c, "na") && /NA\/NaN\/Inf in foreign function call/.test(jsError(c)) && c.r.warnings.some((w) => /NAs omitted from model fitting/.test(w)), reason: RMA_NA },
  { fn: "vcovAdj", when: (c) => units(c) && rError(/objective in x0 returns NA|Downdated VtV/)(c) && jsError(c) === "", reason: SCALE_FAIL },
  { fn: "vcovAdj", when: (c) => onlyRWarning(c, /^convergence code -4 from nloptwrap/), reason: CONVERGENCE },
  { fn: "vcovAdj", when: (c) => units(c) && c.r.error === undefined && jsError(c) === "", reason: KR_UNITS },
];

describe("fuzz1351-emmeans-krprep: Kenward-Roger quantities and emmprep, on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase, Fields };
