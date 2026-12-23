// coxph with a narrow covariate far from 0 (a calendar year, a date) in squares and products is the model at the
// origin: the expected values are those of the fit with the covariate near 0 (experiments/fix1492/P8).
import { describe, expect, it } from "vitest";
import { coxph, coxphResiduals, coxZph, survfitCoxph } from "../src/index.js";
import { contrast, emmeans, emmSummary, emtrends } from "../src/entries/emmeans.js";

const random = (s: number) => (): number => {
  s = (s * 16807) % 2147483647;
  return s / 2147483647;
};
const make = (seed: number, half: number) => {
  const r = random(seed);
  const n = 60;
  const x = Array.from({ length: n }, () => Math.round((2 * r() - 1) * half * 4) / 4);
  const z = x.map(() => (r() < 0.5 ? 0 : 1));
  const time = x.map((v, i) => Math.ceil(-Math.log(1 - r()) * 20 * Math.exp((-0.6 * v) / half - 0.4 * z[i]!)));
  return {
    x, z, time,
    start: time.map((t) => Math.max(0, t - 1 - Math.floor(r() * 12))),
    status: x.map(() => (r() < 0.7 ? 1 : 0)),
    s: x.map(() => (r() < 0.5 ? "u" : "v")),
    id: x.map((_, i) => Math.floor(i / 2)),
    w: x.map(() => 0.3 + 2 * r()),
  };
};
const close = (a: readonly number[], b: readonly number[], tol: number): void => {
  expect(a.length).toBe(b.length);
  const size = Math.max(...b.map((v) => (Number.isFinite(v) ? Math.abs(v) : 0)), 1e-300);
  a.forEach((v, i) => (Number.isFinite(b[i]!) ? expect(Math.abs(v - b[i]!) / size).toBeLessThan(tol) : expect(Object.is(v, b[i]!)).toBe(true)));
};

const cases: [string, string, string, Record<string, unknown>][] = [
  ["efron", "Surv(time, status)", "", {}],
  ["breslow", "Surv(time, status)", "", { ties: "breslow" }],
  ["exact", "Surv(time, status)", "", { ties: "exact" }],
  ["counting process", "Surv(start, time, status)", "", {}],
  ["weights (robust)", "Surv(time, status)", "", { weights: "w" }],
  ["cluster", "Surv(start, time, status)", " + cluster(id)", {}],
  ["strata", "Surv(time, status)", " + strata(s)", {}],
  ["offset", "Surv(time, status)", " + offset(w)", {}],
  ["frailty", "Surv(time, status)", " + frailty(id, distribution = \"gaussian\", theta = 0.4)", {}],
  ["tt()", "Surv(time, status)", " + tt(x)", { tt: (x: number[], t: number[]) => x.map((v, i) => v * Math.log(t[i]! + 1)) }],
];

describe("coxph far from the origin", () => {
  for (const [name, y, more, options] of cases) {
    it(name, () => {
      for (const [formula, half, origins] of [
        ["(x + I(x^2)) * z", 3, [2000, 45000]],
        ["(x + I(x^2)) * z", 60, [45000]],
        ["x + I(x^2)", 3, [2.46e6]],
        ["x * z", 3, [2.46e6]],
      ] as const) {
        const d = make(3, half);
        const at = (c: number): number[][] => {
          const fit = coxph(`${y} ~ ${formula}${more}`, { ...d, x: d.x.map((v) => v + c) }, options);
          const top = fit.coefNames.indexOf({ "x + I(x^2)": "I(x^2)", "x * z": "x:z" }[formula as string] ?? "I(x^2):z");
          const out = [[...fit.loglik], [fit.logtest.statistic, fit.wald, fit.score].filter(Number.isFinite), [fit.coefficients[top]!], [fit.se[top]!], [fit.z[top]!]];
          const special = more.includes("tt") || more.includes("frailty");
          // (the linear predictors differ by a constant: that of the uncentred 0/1 column)
          if (!more.includes("tt")) out.push(fit.linearPredictors.map((v) => v - fit.linearPredictors[0]!));
          if (special) return out;
          if (options.ties !== "exact") {
            out.push(coxphResiduals(fit, { type: "dfbetas" }).map((r) => r[top]!), coxphResiduals(fit, { type: "scaledsch" }).map((r) => r[top]!), coxphResiduals(fit, { type: "schoenfeld" }).map((r) => r[0]!));
            const zph = coxZph(fit);
            out.push([zph.chisq[zph.chisq.length - 1]!]);
          }
          const nd = { x: [c - half / 2, c + half], z: [0, 1] };
          if (!more.includes("cluster") && !more.includes("offset")) {
            const curve = survfitCoxph(fit, { newdata: nd });
            out.push(curve.surv.flat(), curve.stdErr.flat().filter((v) => v < 10));
          }
          const pair = emmSummary(contrast(emmeans(fit, "x", { at: { x: nd.x } }), "pairwise"));
          const slope = emmSummary(emtrends(fit, "x", { var: "x", at: { x: nd.x } }));
          out.push(pair.data.estimate as number[], pair.data.SE as number[], slope.data.SE as number[]);
          return out;
        };
        const near = at(0);
        // (emtrends takes a difference quotient of x^2, which loses digits at 2.46e6)
        for (const c of origins) at(c).forEach((v, k) => close(v, near[k]!, c > 1e6 && k === near.length - 1 ? 0.05 : 2e-5));
      }
    });
  }

  it("an exact alias is NaN at every origin, the others are kept", () => {
    const d = make(5, 3);
    for (const c of [0, 2000, 45000, 2.46e6]) {
      const x = d.x.map((v) => v + c);
      const fit = coxph("Surv(time, status) ~ x + I(x^2) + u + z", { ...d, x, u: x.map((v) => 2 * v - 5) });
      expect(fit.coefficients.map(Number.isNaN)).toEqual([false, false, true, false]);
      expect(fit.se[2]).toBe(0);
    }
  });
});
