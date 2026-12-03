// crr with censoring groups (1.35.0) against cmprsk (oracle/crrcengroup.R, oracle/competing-behaviour.md section
// "1.35.0"): the coefficients, log pseudo-likelihoods, score, information, its inverse, the residuals and the baseline
// hazard within 1e-12 of R's (the score, near 0 at convergence, relative to the information); the variance within 1e-12 of the reference (the sandwich whose censoring term counts
// the failures of every group in the risk-set means), which differs from cmprsk's (NEW-diag-1: cmprsk counts only the
// group's own failures; the fixture's rCheck confirms that reconstruction of R's variance to 1e-15). Where the groups'
// times do not interleave, or with one group, the two agree and the variance is also R's.
import { describe, expect, it } from "vitest";
import { crr } from "../src/index.js";
import { loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("crrCengroup");
const TOL = 1e-12;
const flat = (v: unknown): number[] => (Array.isArray(v) ? v.flatMap(flat) : [num(v as string)]);
function close(actual: unknown, expected: unknown, what: string, scaleOf: "entry" | "max" | number = "entry"): void {
  const a = flat(actual);
  const e = flat(expected);
  expect(a.length, what).toBe(e.length);
  const big = typeof scaleOf === "number" ? scaleOf : Math.max(...e.map(Math.abs));
  a.forEach((x, k) => {
    const scale = scaleOf === "entry" ? Math.abs(e[k]!) : big;
    expect(Math.abs(x - e[k]!), `${what}[${k}] ${x} vs ${e[k]}`).toBeLessThanOrEqual(TOL * Math.max(scale, 1e-300));
  });
}

describe("crr with cengroup", () => {
  fixture.cases.forEach((c, index) => {
    it(`#${index}`, () => {
      const a = c.args as Record<string, unknown>;
      const e = c.expected as Record<string, unknown>;
      const ref = c.reference as Record<string, unknown>;
      const groups = (a.cengroup as string[]).map((g) => (/^[0-9]+$/.test(g) ? Number(g) : g));
      const fit = crr(flat(a.ftime), flat(a.fstatus), (a.cov1 as string[][]).map((r) => r.map(num)), { cengroup: groups });
      expect(num(e.rCheck as string)).toBeLessThan(1e-14);
      close(fit.coefficients, e.coef, "coef");
      close([fit.loglik, fit.loglikNull], [e.loglik, e.loglikNull], "loglik");
      // (the score at convergence is 0 up to cancellation: measured against the information)
      close(fit.score, e.score, "score", Math.max(...flat(e.inf).map(Math.abs)));
      close(fit.inf, e.inf, "inf", "max");
      close(fit.invinf, e.invinf, "invinf", "max");
      close(fit.res, e.res, "res", "max");
      close(fit.uftime, e.uftime, "uftime");
      close(fit.bfitj, e.bfitj, "bfitj");
      expect(fit.n).toBe(e.n);
      close(fit.var, ref.var, "var (reference)", "max");
      close(fit.se, ref.se, "se (reference)");
    });
  });
});
