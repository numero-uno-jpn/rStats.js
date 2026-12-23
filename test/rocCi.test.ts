// ciSe, ciSp, ciThresholds and coords' input (1.48.0 B2) against pROC's ci.se, ci.sp, ci.thresholds and
// coords(input = "specificity" / "sensitivity") (oracle/rocci.R, experiments/w148/b2/01 to 03): every limit and median
// within 1e-13, the random stream after the call (next), R's warnings and errors.
import { describe, expect, it } from "vitest";
import { smoothRoc, ciCoords, ciSe, ciSp, ciThresholds, coords, roc, runif, setSeed } from "../src/index.js";
import { loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("rocCi");
const nums = (v: unknown): number[] => (Array.isArray(v) ? v.map((x) => num(x as string)) : [num(v as string)]);
const close = (got: number, want: number, what: string): void => {
  if (!Number.isFinite(want)) expect(got, what).toBe(want);
  else expect(Math.abs(got - want), `${what}: ${got} vs ${want}`).toBeLessThanOrEqual(1e-13 * Math.max(1, Math.abs(want)));
};

describe("ci.se, ci.sp, ci.thresholds and coords' input against pROC", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, unknown>;
    it(`#${index} ${String(a.kind)}`, () => {
      const e = c.expected as Record<string, unknown> & { error?: string; warnings?: string[]; next?: string };
      const r = roc({ controls: nums(a.controls), cases: nums(a.cases) }, a.direction === undefined ? {} : { direction: a.direction as ">" });
      const common = {
        ...(a.confLevel === undefined ? {} : { confLevel: num(a.confLevel as string) }),
        ...(a.bootN === undefined ? {} : { bootN: num(a.bootN as string) }),
        ...(a.bootStratified === undefined ? {} : { bootStratified: a.bootStratified as boolean }),
      };
      const x = typeof a.x === "string" && Number.isNaN(Number(a.x)) ? a.x : a.x === undefined ? undefined : nums(a.x);
      const run = (): unknown => {
        if (a.kind === "smooth") {
          return smoothRoc(r, {
            method: "fitdistr", n: num(a.n as string),
            ...(a.density === undefined ? {} : { density: a.density as string }),
            ...(a.densityControls === undefined ? {} : { densityControls: a.densityControls as string }),
            ...(a.densityCases === undefined ? {} : { densityCases: a.densityCases as string }),
          });
        }
        if (a.kind !== "coords") setSeed(num(a.seed as string));
        // (R's default is seq(0, 1, 0.1), i * 0.1: given here. rStats.js's default is the decimals 0, 0.1, ..., 1 since 1.49.2)
        const seq = Array.from({ length: 11 }, (_, i) => i * 0.1);
        if (a.kind === "se") return ciSe(r, (x as number[] | undefined) ?? seq, common);
        if (a.kind === "sp") return ciSp(r, (x as number[] | undefined) ?? seq, common);
        if (a.kind === "th") {
          return ciThresholds(r, x as string | number[] | undefined, {
            ...common,
            ...(a.bestMethod === undefined ? {} : { bestMethod: a.bestMethod as string }),
            ...(a.bestWeights === undefined ? {} : { bestWeights: nums(a.bestWeights) }),
          });
        }
        if (a.kind === "cc") {
          const ret = (Array.isArray(a.ret) ? (a.ret as string[]) : a.ret === undefined ? undefined : [a.ret as string])?.map((n) => (n === "closest.topleft" ? "closestTopleft" : n));
          return ciCoords(r, x as number[], { ...common, input: a.input as string, ...(ret === undefined ? {} : { ret: ret as never }) });
        }
        return coords(r, x as string | number[], { input: a.input as string });
      };
      if (e.error === "missing value where TRUE/FALSE needed") {
        // a non-stratified replicate without controls or cases: pROC stops, rStats.js leaves it out (as ciCoords)
        expect((run() as { warnings: string[] }).warnings).toEqual(["NA value(s) produced during bootstrap were ignored."]);
        return;
      }
      if (e.error !== undefined) {
        expect(run).toThrow();
        return;
      }
      // recorded difference (1.49.2, review htest-3 F3): a Poisson or geometric density on pROC's n points, between the
      // integers, where its probabilities are 0; here the points are the integers
      if (a.kind === "smooth" && (a.density === "poisson" || a.density === "geometric")) {
        const n = num(a.n as string), data = [...r.controls, ...r.cases];
        if (n !== Math.max(...data) - Math.min(...data) + 1) {
          const t = run() as { auc: number };
          expect(Math.abs(t.auc - num(e.auc as string))).toBeGreaterThan(1e-3);
          return;
        }
      }
      // (R's fit of a constant sample gives NaN, rStats.js stops)
      if (a.kind === "smooth" && nums(e.se).some(Number.isNaN)) {
        expect(run).toThrow(/cannot be fitted/);
        return;
      }
      const t = run() as Record<string, unknown> & { warnings: string[] };
      if (a.kind === "coords") {
        const names: Record<string, string> = { lr_pos: "lrPos", lr_neg: "lrNeg", "closest.topleft": "closestTopleft" };
        for (const [k, v] of Object.entries(e)) {
          const got = t[names[k] ?? k] as number[];
          const want = nums(v);
          expect(got.length).toBe(want.length);
          got.forEach((g, i) => close(g, want[i]!, `${k}[${i}]`));
        }
        return;
      }
      if (a.kind === "smooth") {
        // the closed-form fits agree with R's to 1e-12; the fits by BFGS (logistic, Cauchy, gamma, Weibull) to the
        // optimum of the likelihood, where R's optim stops short of it (D1584; R's logistic fit of the cases of #42 is 5e-4 from the optimum, experiments/w148/b2/06): 5e-4
        const exact = !["logistic", "cauchy", "gamma", "weibull"].includes(String(a.density ?? "normal")) && a.densityControls === undefined;
        const tol = exact ? 1e-12 : 5e-4;
        const sm = t as unknown as { sensitivities: number[]; specificities: number[]; auc: number };
        const want = { se: nums(e.se), sp: nums(e.sp), auc: num(e.auc as string) };
        sm.sensitivities.forEach((v, i) => expect(Math.abs(v - want.se[i]!), `se[${i}]`).toBeLessThanOrEqual(tol));
        sm.specificities.forEach((v, i) => expect(Math.abs(v - want.sp[i]!), `sp[${i}]`).toBeLessThanOrEqual(tol));
        expect(Math.abs(sm.auc - want.auc)).toBeLessThanOrEqual(tol);
        return;
      }
      expect(runif(1)[0]!).toBe(num(e.next as string));
      expect(t.warnings).toEqual(e.warnings);
      const rows = (v: unknown): number[][] => (v as unknown[]).map(nums);
      const cmp = (got: number[][], want: number[][], what: string): void => {
        expect(got.length).toBe(want.length);
        got.forEach((row, i) => row.forEach((v, j) => close(v, want[i]![j]!, `${what}[${i}][${j}]`)));
      };
      if (a.kind === "th") {
        // (R reads the thresholds back from the row names, 15 digits)
        const th = nums(e.thresholds);
        expect((t.thresholds as number[]).length).toBe(th.length);
        (t.thresholds as number[]).forEach((v, i) => (Number.isFinite(v) ? expect(Math.abs(v - th[i]!)).toBeLessThanOrEqual(1e-14 * Math.max(1, Math.abs(v))) : expect(v).toBe(th[i])));
        cmp(t.specificity as number[][], rows(e.sp), "sp");
        cmp(t.sensitivity as number[][], rows(e.se), "se");
      } else if (a.kind === "cc") {
        const ci = t.ci as Record<string, number[][]>;
        const want = e.ci as Record<string, unknown[]>;
        for (const k of Object.keys(want)) cmp(ci[k === "closest.topleft" ? "closestTopleft" : k]!, want[k]!.map(nums), k);
      } else cmp(t.ci as number[][], rows(e.ci), "ci");
    });
  });
  it("coords' threshold of the exact points, NaN between them", () => {
    const r = roc({ controls: [1, 2, 2, 3, 5, 7, 4, 3], cases: [2, 4, 5, 5, 8, 9, 10, 6] });
    expect(coords(r, [0.5, 0.875], { input: "specificity" }).threshold).toEqual([NaN, 5.5]);
    expect(() => coords(r, 0.5, { input: "bad" })).toThrow();
  });
  it("the defaults: ciSe at 0, 0.1, ..., 1 and ciThresholds at the corners", () => {
    const r = roc({ controls: [1, 2, 2, 3, 5, 7, 4, 3], cases: [2, 4, 5, 5, 8, 9, 10, 6] });
    setSeed(1);
    expect(ciSe(r, undefined, { bootN: 10 }).at.length).toBe(11);
    expect(ciThresholds(r, undefined, { bootN: 10 }).thresholds).toEqual([1.5, 3.5, 4.5, 5.5, 7.5]);
  });
});
