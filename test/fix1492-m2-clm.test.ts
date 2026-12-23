// K5 and K14 (experiments/fix1492/K/findings.md): what is computed after a clm fit whose scale or location covariate
// lies far from 0 (a date) or has small or large units is that of the same model at the origin.
import { describe, expect, it } from "vitest";
import { clm, clmConvergence, clmPredict, clmScaleTest, clmSlice } from "../src/models/clm.js";
import { emmeans, emmSummary } from "../src/models/emmeans.js";

let state = 5;
const random = (): number => (state = (state * 16807) % 2147483647) / 2147483647;
const n = 90;
const x = Array.from({ length: n }, () => Math.round((30 + 16 * (random() - 0.5)) * 10) / 10);
const G = x.map((_, i) => "123"[i % 3]!);
const o = x.map((v, i) => {
  const t = 0.3 * (v - 30) + 1.5 * (i % 3 === 1 ? 1 : 0) + Math.exp(0.05 * (v - 30)) * 4 * (random() - 0.5);
  return t < -0.8 ? "a" : t < 1 ? "b" : "c";
});
const levels = { o: ["a", "b", "c"] };
const flat = (v: unknown): number[] => (Array.isArray(v) ? v.flatMap(flat) : [v as number]);
const same = (got: unknown, want: unknown, tolerance = 1e-6) => {
  const a = flat(got), b = flat(want);
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - b[i]!), `entry ${i}: ${v} for ${b[i]}`).toBeLessThanOrEqual(tolerance * (Math.abs(b[i]!) + 1e-3)));
};

describe("clm with a scale covariate far from 0", () => {
  const fit = (k: number) => clm("o ~ G", { o, G, X: x.map((v) => v + k) }, { scale: "~ X", levels });
  const newdata = (k: number) => ({ G: ["1", "2"], X: [25 + k, 35 + k] });
  for (const k of [2000, 45000, 2.46e6]) {
    const tolerance = k > 1e6 ? 1e-4 : 1e-6;
    it(`predictions, + ${k}`, () => {
      const base = fit(0), far = fit(k);
      for (const type of ["prob", "cum.prob", "linear.predictor"] as const) {
        const get = (f: typeof base, shift: number) => {
          const r = clmPredict(f, { newdata: newdata(shift), type, seFit: true });
          return type === "prob" ? [r.fit, r.seFit] : type === "cum.prob" ? [r.cprob1, r.seCprob1] : [r.eta1!.map((v) => (v as number[]).slice(0, 2)), r.seEta1!.map((v) => (v as number[]).slice(0, 2))];
        };
        same(get(far, k), get(base, 0), tolerance);
      }
      same(far.fittedValues, base.fittedValues, tolerance);
      same(clmPredict(far).fit, clmPredict(base).fit, tolerance);
    });
    it(`emmeans, + ${k}`, () => {
      for (const mode of ["latent", "mean.class", "cum.prob"] as const) {
        const get = (f: ReturnType<typeof fit>) => {
          const t = emmSummary(emmeans(f, "G", { mode })).data;
          return [t.emmean ?? t["cum.prob"] ?? t["mean.class"], t.SE];
        };
        same(get(fit(k)), get(fit(0)), tolerance);
      }
    });
  }
});

it("slices of a fit with a scale covariate at + 2000 are those of its likelihood", () => {
  const f = clm("o ~ G", { o, G, X: x.map((v) => v + 2000) }, { scale: "~ X", levels });
  const s = clmSlice(f, { grid: 3, parm: 3 }).slices[0]!;
  expect(s.logLik[1]).toBeCloseTo(0, 6);
  expect(s.logLik[0]!).toBeCloseTo(clmSlice(clm("o ~ G", { o, G, X: x }, { scale: "~ X", levels }), { grid: 3, parm: 3 }).slices[0]!.logLik[0]!, 5);
});

describe("clmConvergence and clmScaleTest after a move or a change of units of a covariate", () => {
  for (const [label, move, unit] of [["+ 45000", (v: number) => v + 45000, 1], ["+ 2.46e6", (v: number) => v + 2.46e6, 1], ["x 1e6", (v: number) => v * 1e6, 1e6], ["x 1e-6", (v: number) => v * 1e-6, 1e-6]] as const) {
    it(label, () => {
      const base = clm("o ~ G + X", { o, G, X: x }, { levels }), moved = clm("o ~ G + X", { o, G, X: x.map(move) }, { levels });
      const a = clmConvergence(base), b = clmConvergence(moved);
      // (the location coefficients' standard errors: the thresholds' move with the origin)
      same(b.coefficients.stdErr[4]! * unit, a.coefficients.stdErr[4]!, 1e-4);
      same(b.coefficients.stdErr.slice(2, 4), a.coefficients.stdErr.slice(2, 4), 1e-4);
      expect(b.eigenValues.every((v) => v > 0)).toBe(true);
      // the determinant of the Hessian is that of the model: a move leaves it, a unit u multiplies it by u^2
      const logDet = (v: number[]) => v.reduce((s, t) => s + Math.log(t), 0);
      same(logDet(b.eigenValues) - 2 * Math.log(unit), logDet(a.eigenValues), 1e-3);
      same(clmScaleTest(moved).values.slice(1).map((r) => r[1]), clmScaleTest(base).values.slice(1).map((r) => r[1]), 1e-6);
    });
  }
});
