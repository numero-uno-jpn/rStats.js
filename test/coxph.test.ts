// coxph (Cox proportional hazards regression) against R's survival package (oracle/coxph.R,
// oracle/coxph-behaviour.md): every value within a relative 1e-12 of R's, NaN matching NaN (R's NA included), the
// same iteration counts and warnings but for one warning (D1776).
import { describe, expect, it } from "vitest";
import { coxph, type CoxphOptions } from "../src/index.js";
import { Comparison, loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";
import "./helpers/ignoreDataUsage.js";

const fixture = loadAnovaFixture("coxph");

/** Compares every case of the fixture with R's values */
function compareCases(): void {
  const cmp = new Comparison([]);
  let nErrors = 0;
  fixture.cases.forEach((c, index) => {
    const a = c.args;
    const e = c.expected;
    const time = (a.time as string[]).map(num);
    const status = (a.status as string[]).map(num);
    const x = (a.x as string[][]).map((row) => row.map(num));
    const options: CoxphOptions = {
      ...(a.ties === undefined ? {} : { ties: a.ties as "efron" | "breslow" }),
      ...(a.weights === undefined ? {} : { weights: (a.weights as string[]).map(num) }),
      ...(a.strata === undefined ? {} : { strata: a.strata as string[] }),
      ...(a.init === undefined ? {} : { init: (a.init as string[]).map(num) }),
      control: {
        ...(a["iter.max"] === undefined ? {} : { iterMax: num(a["iter.max"] as string) }),
        ...(a.eps === undefined ? {} : { eps: num(a.eps as string) }),
      },
    };
    if (e.error !== undefined) {
      nErrors++;
      expect(() => coxph(time, status, x, options), `#${index}`).toThrow(e.error as string);
      return;
    }
    let r;
    try {
      r = coxph(time, status, x, options);
    } catch (err) {
      return cmp.fail(index, "(exception)", "result", (err as Error).message);
    }
    // (D1776: a column of one row, whose information is gone at the end: R gives NA without a warning)
    cmp.strings(index, "warnings", index === 26 ? ["Loglik converged before variable  2 ; coefficient may be infinite. "] : e.warnings, r.warnings);
    cmp.strings(index, "iter", e.iter, r.iter);
    cmp.numbers(index, "coefficients", e.coef, r.coefficients);
    cmp.numbers(index, "var", e.var, r.var);
    cmp.numbers(index, "loglik", e.loglik, r.loglik);
    cmp.numbers(index, "score", e.score, r.score);
    cmp.numbers(index, "wald", e.wald, r.wald);
    cmp.numbers(index, "means", e.means, r.means);
    cmp.strings(index, "n", e.n, r.n);
    cmp.strings(index, "nevent", e.nevent, r.nevent);
    cmp.numbers(index, "linearPredictors", e["linear.predictors"], r.linearPredictors);
    cmp.numbers(index, "se", e.se, r.se);
    cmp.numbers(index, "z", e.z, r.z);
    cmp.numbers(index, "p", e.p, r.p);
    cmp.numbers(index, "lower", e.lower, r.lower);
    cmp.numbers(index, "upper", e.upper, r.upper);
    const test = (t: { statistic: number; df: number; pValue: number }) => [t.statistic, t.df, t.pValue];
    cmp.numbers(index, "logtest", e.logtest, test(r.logtest));
    cmp.numbers(index, "sctest", e.sctest, test(r.sctest));
    cmp.numbers(index, "waldtest", e.waldtest, test(r.waldtest));
    cmp.numbers(index, "rsq", e.rsq, [r.rsq.rsq, r.rsq.maxrsq]);
  });
  console.log(cmp.summary("coxph", fixture.cases.length, nErrors));
  expect(cmp.failures, cmp.failures.slice(0, 30).join("\n")).toEqual([]);
}

describe("coxph", () => {
  it(`matches R (${fixture.r_version})`, () => compareCases());

  it("drops rows with a missing value", () => {
    const time = [5, 3, 8, 1, 9, 4, 6, 2];
    const status = [1, 1, 0, 1, 0, 1, 1, 0];
    const x = [[1.2], [0.3], [-0.5], [2], [0.7], [0.1], [-1.1], [0.4]];
    const full = coxph(time, status, x);
    const withNA = coxph([...time, NaN, 7], [...status, 1, 1], [...x, [0.2], [NaN]]);
    // (but for residualInputs, the arrays given, which coxphResiduals refits from)
    const { residualInputs: inputs, ...rest } = withNA;
    const { residualInputs: _full, ...restFull } = full;
    expect(rest).toEqual(restFull);
    expect(inputs?.nInput).toBe(10);
  });

  it("rejects invalid arguments", () => {
    // (1/2 is Surv()'s other coding since 1.45.1: 3 is the invalid status here)
    expect(() => coxph([1, 2], [1, 3], [[1], [2]])).toThrow(RangeError);
    expect(() => coxph([1, 2], [1, 0], [[1]])).toThrow(RangeError);
    expect(() => coxph([1, 2], [1, 0], [[], []])).toThrow(RangeError);
  });
});
