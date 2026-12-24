// 1.35.0: edge cases of emmPlotData's comparison arrows (the rule: experiments/feat135-arrows-log.md). R's arrows are
// invariant to the scale and the shift of the means (experiment 1: ×10, ×0.01, +100) and depend only on the d_ij and
// e_ij (experiment 2), so the extreme cases are checked by those invariances against the R-checked case arr5 of
// test/arrows135.test.ts; degenerate groups by what the rule gives.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, lm } from "../src/index.js";
import { emmeans } from "../src/entries/emmeans.js";
import { emmPlotData } from "../src/entries/plot.js";
import { comparisonArrows } from "../src/plot/emmeans.js";
import { noteTime } from "./helpers/timing.js";

const fx3 = JSON.parse(readFileSync(new URL("./fixtures/emmeans135.json", import.meta.url), "utf8")).cf as Record<string, any>;
const base = fx3.arr5.value;
const y0: number[] = base.data.map((r: any) => r.y);
const A: string[] = base.data.map((r: any) => r.A);

/** The arrows' lengths (left, right) of emmPlotData for one-way data */
function lengths(y: readonly number[], g: readonly string[] = A, opts: Parameters<typeof emmPlotData>[1] = {}, weights?: number[]): { left: number[]; right: number[]; m: number[]; warnings: string[] } {
  const fit = lm("y ~ A", { y: [...y], A: [...g] }, weights === undefined ? {} : { weights });
  const out = emmPlotData(emmeans(fit, "A"), { comparisons: true, ...opts });
  const rows = out.layers.means;
  const m = rows.map((r) => Number(r["the.emmean"]));
  return { m, left: rows.map((r, i) => m[i]! - Number(r.lcmpl)), right: rows.map((r, i) => Number(r.rcmpl) - m[i]!), warnings: out.meta.warnings };
}

function expectScaled(ours: number[], ref: number[], s: number, tol: number): void {
  ours.forEach((o, i) => {
    if (Number.isNaN(ref[i]!)) expect(o).toBeNaN();
    else expect(Math.abs(o / s - ref[i]!) / ref[i]!, `${i}: ${o / s} vs ${ref[i]}`).toBeLessThanOrEqual(tol);
  });
}

describe("comparison arrows: edge cases", () => {
  const ref = lengths(y0);

  it("the scale of the response: ×1e±150, ×1e±300 give the arrows × the scale", () => {
    for (const s of [1e150, 1e-150, 1e300, 1e-300]) {
      const out = lengths(y0.map((v) => v * s));
      expectScaled(out.left, ref.left, s, 1e-12);
      expectScaled(out.right, ref.right, s, 1e-12);
    }
  });

  it("a large common value: + 1e8 leaves the arrows (within the rounding of the means)", () => {
    const out = lengths(y0.map((v) => v + 1e8));
    expectScaled(out.left, ref.left, 1, 1e-7);
    expectScaled(out.right, ref.right, 1, 1e-7);
  });

  it("weights: all 1e200 or 1e-200 (the same SEs) leave the arrows; a weight 0 drops its observation", () => {
    for (const w of [1e200, 1e-200]) {
      const out = lengths(y0, A, {}, y0.map(() => w));
      expectScaled(out.left, ref.left, 1, 1e-12);
      expectScaled(out.right, ref.right, 1, 1e-12);
    }
    const w0 = y0.map((_, i) => (i === 0 ? 0 : 1));
    const dropped = lengths(y0.slice(1), A.slice(1));
    const out = lengths(y0, A, {}, w0);
    expectScaled(out.left, dropped.left, 1, 1e-12);
    expectScaled(out.right, dropped.right, 1, 1e-12);
  });

  it("a missing response drops its observation", () => {
    const yNa = [NaN, ...y0.slice(1)];
    const out = lengths(yNa);
    const dropped = lengths(y0.slice(1), A.slice(1));
    expectScaled(out.left, dropped.left, 1, 1e-12);
    expectScaled(out.right, dropped.right, 1, 1e-12);
  });

  it("all means equal: every arrow NaN (each mean is tied with the lowest and the highest), no warning", () => {
    const g = ["a", "a", "b", "b", "c", "c"];
    const out = lengths([1, 2, 1, 2, 1, 2], g);
    expect(out.left.every(Number.isNaN) && out.right.every(Number.isNaN)).toBe(true);
    expect(out.warnings).toEqual([]);
  });

  it("one mean (k = 1): no arrows; two means: e/2 each, limited to the range widened by 2%", () => {
    expect(comparisonArrows([3], [[0]])).toEqual({ left: [NaN], right: [NaN], discrepancies: [], negative: false });
    const two = comparisonArrows([0, 2], [[0, 1.7], [1.7, 0]]);
    expect(two.right[0]).toBeCloseTo(0.85, 12);
    expect(two.left[1]).toBeCloseTo(0.85, 12);
    const near = comparisonArrows([0, 0.3], [[0, 1], [1, 0]]);
    expect(near.right[0]).toBeCloseTo(0.306, 14);
  });

  it("means far apart relative to their margins (d/e up to 1e200): finite arrows, the weights capped at d/e = 1e4", () => {
    for (const d of [1e6, 1e50, 1e200]) {
      const a = comparisonArrows([0, d, 2 * d], [[0, 1, 1.2], [1, 0, 1.1], [1.2, 1.1, 0]]);
      for (const v of [a.right[0]!, a.left[1]!, a.right[1]!, a.left[2]!]) expect(Number.isFinite(v) && v > 0, String(v)).toBe(true);
      // (the constraints are then nearly exact: R_1 + L_2 = e_12)
      expect(a.right[0]! + a.left[1]!).toBeCloseTo(1, 6);
    }
  });

  it("a margin of error 0 (a perfect fit) or a non-estimable mean: no arrows for the group", () => {
    const g = ["a", "a", "b", "b", "c", "c"];
    const perfect = lengths([1, 1, 2, 2, 4, 4], g);
    expect(perfect.left.every(Number.isNaN) && perfect.right.every(Number.isNaN)).toBe(true);
    const d = { y: [1, 2, 3, 4, 5, 6, 7], G: ["a", "a", "b", "b", "a", "b", "a"], H: ["u", "v", "u", "v", "u", "u", "w"] };
    const out = emmPlotData(emmeans(lm("y ~ G + H", d), "G"), { comparisons: true });
    expect(out.layers.means.length).toBe(2);
    const ne = emmPlotData(emmeans(lm("y ~ G * H", d), ["G", "H"]), { comparisons: true }).layers.means;
    expect(ne.some((r) => Number.isNaN(Number(r["the.emmean"])))).toBe(true);
    expect(ne.every((r) => Number.isNaN(Number(r.lcmpl)) && Number.isNaN(Number(r.rcmpl)))).toBe(true);
  });

  it("separation in a logistic glm (huge SEs): arrows on the logit scale, finite", () => {
    const d = { yb: [0, 0, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0], G: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "c", "c", "c"] };
    const out = emmPlotData(emmeans(glm("yb ~ G", d, { family: "binomial" }), "G"), { comparisons: true }).layers.means;
    for (const r of out) for (const c of ["lcmpl", "rcmpl"]) { const v = Number(r[c]); expect(Number.isNaN(v) || Number.isFinite(v)).toBe(true); }
  });

  it("many levels: 60 means (1770 comparisons) in well under a few seconds", () => {
    const k = 60;
    const y: number[] = [], g: string[] = [];
    for (let i = 0; i < k; i++) for (let j = 0; j < 3; j++) { y.push(Math.sin(i * 1.3) + 0.1 * j + 0.01 * i); g.push(`l${String(i).padStart(2, "0")}`); }
    const t0 = performance.now();
    const out = lengths(y, g, { comparisonAdjust: "bonferroni" });
    noteTime(performance.now() - t0, 5000);
    expect(out.left.filter(Number.isFinite).length).toBe(k - 1);
  });
});
