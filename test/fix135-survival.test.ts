// Regression tests of the fixes of 1.35.0 to the survival fits (BUG-survival-1 to 5 of
// briefs/check-1.35/survival-done.ja.md; experiments/check135-fix-log.md). R's values from
// experiments/check135-fix-oracle.R (its output experiments/check135-fix-oracle.json); the inputs are the reports'
// reproductions and probe 3's data.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { coxph, survfitCoxph, survreg } from "../src/entries/tests.js";
import { loadAnovaFixture } from "./helpers/anova.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const R = JSON.parse(readFileSync(new URL("../experiments/check135-fix-oracle.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: string): number => (v === "NA" || v === "NaN" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const nums = (v: unknown): number[] => [v].flat(2).map((x) => num(String(x)));
/** Each value within tol relative (absolute below 1), NaN where R has NA or NaN */
function close(actual: readonly number[], expected: readonly number[], tol: number, what: string): void {
  expect(actual.length, what).toBe(expected.length);
  actual.forEach((a, i) => {
    const e = expected[i]!;
    if (Number.isNaN(e)) expect(a, `${what}[${i}]`).toBeNaN();
    else expect(Math.abs(a - e), `${what}[${i}]: ${a} vs R ${e}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(e)));
  });
}

describe("coxph with offset() in the formula (BUG-survival-1)", () => {
  it("R's coefficient, variance, log-likelihoods, score test and linear predictors (with the offset)", () => {
    const f = coxph("Surv(t, s) ~ x1 + offset(o)", {
      t: [5, 3, 8, 1, 9, 4, 6, 2], s: [1, 1, 0, 1, 0, 1, 1, 1], x1: [0.1, 1, -0.3, 1.2, 0, 0.5, -1, 2], o: [0, 1, 0, 1, 0, 1, 0, 0],
    });
    const r = R.s1.value;
    close(f.coefficients, nums(r.coef), 1e-9, "coef");
    close(f.var.flat(), nums(r.var), 1e-9, "var");
    close(f.loglik, nums(r.loglik), 1e-9, "loglik");
    close([f.score], nums(r.score), 1e-9, "score");
    close(f.linearPredictors, nums(r.lp), 1e-9, "lp");
  });
  it("survfitCoxph refuses a fit with an offset (not implemented)", () => {
    const f = coxph("Surv(t, s) ~ x1 + offset(o)", { t: [5, 3, 8, 1, 9, 4], s: [1, 1, 0, 1, 0, 1], x1: [0.1, 1, -0.3, 1.2, 0, 0.5], o: [0, 1, 0, 1, 0, 1] });
    expect(() => survfitCoxph(f)).toThrow(/offset/);
  });
});

describe("survfitCoxph's log-log limits before the first event (BUG-survival-2)", () => {
  it("1 where the curve is 1, as R", () => {
    const fit = coxph("Surv(t, s) ~ x", { t: [1, 2, 3, 4, 5, 6, 7, 8], s: [0, 1, 1, 0, 1, 1, 0, 1], x: [0.5, -0.2, 1.1, 0.3, -0.7, 0.9, 0.1, -0.4] });
    const sf = survfitCoxph(fit, { confType: "log-log" });
    const r = R.s2.value;
    close(sf.time, nums(r.time), 0, "time");
    close(sf.surv[0]!, nums(r.surv), 1e-9, "surv");
    close(sf.lower[0]!, nums(r.lower), 1e-8, "lower");
    close(sf.upper[0]!, nums(r.upper), 1e-8, "upper");
  });
});

describe("survreg with a gaussian or logistic response far from 1 (BUG-survival-3)", () => {
  for (const [key, v] of Object.entries(R.s3 as Record<string, { value: Record<string, unknown> }>)) {
    it(`${key}: R's fit (rStats.js gave NaN coefficients near 3e4 and stopped early near 1e-6)`, () => {
      const k = num(String(v.value.k));
      const t = [1.2, 2.3, 2.9, 4.1, 5.5, 5.9, 7.4, 8.8].map((u) => u * k);
      const f = survreg("Surv(t, s) ~ x", { t, s: [1, 1, 1, 1, 1, 1, 1, 1], x: [0, 1, 0, 1, 0, 1, 0, 1] }, { dist: v.value.dist as "gaussian" });
      close(f.coefficients.map((c) => c / k), nums(v.value.coef).map((c) => c / k), 1e-8, "coef / k");
      close(f.scale.map((c) => c / k), nums(v.value.scale).map((c) => c / k), 1e-8, "scale / k");
      close(f.loglik, nums(v.value.loglik), 1e-9, "loglik");
      // the variance in units of k^2 for the coefficients
      const q = f.var.length;
      const unit = (a: number, b: number) => (a < q - 1 ? k : 1) * (b < q - 1 ? k : 1);
      close(f.var.flatMap((row, a) => row.map((x, b) => x / unit(a, b))), nums(v.value.var).map((x, i) => x / unit(Math.floor(i / q), i % q)), 1e-7, "var");
    });
  }
});

describe("the infinite-coefficient warning of counting-process coxph (BUG-survival-4)", () => {
  // test/fixtures/coxphCounting.json case 31: (0, stop] data, eps 0.01, converged after one iteration
  const a = loadAnovaFixture("coxphCounting").cases[31]!.args as Record<string, unknown>;
  const v = (k: string) => (a[k] as string[]).map(Number);
  const x = (a.x as string[][]).map((r) => r.map(Number));
  for (const r of R.s4 as { value: { toler: string[] }; warnings: string[] }[]) {
    const toler = num(r.value.toler[0]!);
    it(`toler.inf ${toler}: R's warning (${r.warnings.length === 0 ? "none" : r.warnings[0]})`, () => {
      const f = coxph(v("stop"), v("status"), x, { start: v("start"), control: { eps: 0.01, tolerInf: toler } });
      expect(f.warnings).toEqual(r.warnings);
    });
  }
});

describe("survreg with an aliased column on 3 observations (BUG-survival-5)", () => {
  const d = { t: [24.414, 4.455, 19.004], s: [1, 0, 1], x2: [1, 1, 1] };
  it("loglogistic: R's fit (rStats.js stopped after one iteration below the null fit)", () => {
    const f = survreg("Surv(t, s) ~ x2", d, { dist: "loglogistic" });
    const r = R.s5[0].value;
    close(f.coefficients, nums(r.coef), 1e-8, "coef");
    close(f.scale, nums(r.scale), 1e-8, "scale");
    close(f.loglik, nums(r.loglik), 1e-9, "loglik");
  });
  it("weibull: the intercept-only fit (R runs out of iterations at a log-likelihood of -296, D1016)", () => {
    const f = survreg("Surv(t, s) ~ x2", d, { dist: "weibull" });
    const r = R.s5[1];
    expect(r.warnings).toContain("Ran out of iterations and did not converge");
    expect(num(r.value.loglik[1])).toBeLessThan(-290);
    close(f.loglik, [num(r.value.loglik[0]), num(r.value.loglik[0])], 1e-9, "loglik");
    expect(f.coefficients[1]).toBeNaN();
    expect(f.warnings).toEqual([]);
  });
});
