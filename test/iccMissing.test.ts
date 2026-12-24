// psych's ICC with missing ratings (REML of the crossed model; 1.35.0) against R (oracle/iccmissing.R, fixture
// iccMissing). psych's lme4 fit stops early (up to 1e-3 relative from the optimum in one case); the fixture's
// reference refits with lme4's optimiser at a tight tolerance (about 1e-7), and its REML criterion is the check that
// rStats.js reaches the optimum: rStats.js's criterion is not above it.
import { describe, expect, it } from "vitest";
import { ICC, type ICCResult } from "../src/index.js";
import { num } from "./helpers/fixture.js";
import { arg, loadHTestFixture } from "./helpers/htest.js";
import { noteTime } from "./helpers/timing.js";

const fixture = loadHTestFixture("iccMissing");

const matrixOf = (v: unknown): number[][] => (v as string[][]).map((r) => r.map(num));
const rel = (a: number, b: number, floor = 0): number => (a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(b), floor));

/** The REML criterion (-2 log restricted likelihood) of the crossed model at the given variances, by dense algebra */
function remlCriterion(x: number[][], v: { subject: number; rater: number; residual: number }): number {
  const cells: [number, number, number][] = [];
  x.forEach((r, i) => r.forEach((y, j) => Number.isNaN(y) || cells.push([i, j, y])));
  const N = cells.length;
  // V = σs² Zs Zs' + σr² Zr Zr' + σe² I; criterion log|V| + log(1'V⁻¹1) + y'Py + (N - 1) log(2π)
  const V = cells.map(([i1, j1], a) =>
    cells.map(([i2, j2], b) => (i1 === i2 ? v.subject : 0) + (j1 === j2 ? v.rater : 0) + (a === b ? v.residual : 0)),
  );
  // Cholesky
  const L = V.map((r) => r.map(() => 0));
  let logDet = 0;
  for (let j = 0; j < N; j++) {
    let d = V[j]![j]!;
    for (let l = 0; l < j; l++) d -= L[j]![l]! ** 2;
    L[j]![j] = Math.sqrt(d);
    logDet += Math.log(d);
    for (let i = j + 1; i < N; i++) {
      let s = V[i]![j]!;
      for (let l = 0; l < j; l++) s -= L[i]![l]! * L[j]![l]!;
      L[i]![j] = s / L[j]![j]!;
    }
  }
  const solveL = (b: number[]): number[] => {
    const w: number[] = [];
    for (let i = 0; i < N; i++) {
      let s = b[i]!;
      for (let l = 0; l < i; l++) s -= L[i]![l]! * w[l]!;
      w.push(s / L[i]![i]!);
    }
    return w;
  };
  const w1 = solveL(cells.map(() => 1));
  const wy = solveL(cells.map((c) => c[2]));
  const a = w1.reduce((s, v) => s + v * v, 0);
  const b = w1.reduce((s, v, i) => s + v * wy[i]!, 0);
  const yy = wy.reduce((s, v) => s + v * v, 0);
  return logDet + Math.log(a) + yy - (b * b) / a + (N - 1) * Math.log(2 * Math.PI);
}

describe("ICC with missing ratings (psych's lmer path)", () => {
  it(`reaches the REML optimum (lme4 at a tight tolerance) and agrees with psych (${fixture.r_version})`, () => {
    const failures: string[] = [];
    let worstPsych = 0;
    let worstRef = 0;
    fixture.cases.forEach((c, index) => {
      const x = matrixOf(c.args.x);
      const alpha = arg.num(c.args.alpha);
      const r: ICCResult = ICC(x, alpha === undefined ? {} : { alpha });
      const e = c.expected as Record<string, unknown>;
      const ref = c.reference as Record<string, unknown>;
      const v = r.variances!;
      // the REML criterion at rStats.js's components (dense algebra) is not above lme4's tight fit's
      const crit = remlCriterion(x, v);
      const rcrit = num(ref.REMLcrit as string);
      if (!(crit <= rcrit + 1e-9 * Math.abs(rcrit))) failures.push(`#${index} REML criterion ${crit} > R's ${rcrit}`);
      // and the components agree with the tight fit to its accuracy (1e-5 of the total variance)
      const rv = (ref.lme as string[]).map(num);
      const total = rv[0]! + rv[1]! + rv[2]!;
      [v.subject, v.rater, v.residual].forEach((got, i) => {
        const d = Math.abs(got - rv[i]!) / total;
        worstRef = Math.max(worstRef, d);
        if (!(d <= 1e-5)) failures.push(`#${index} variance ${i}: ${got} / tight ${rv[i]} (${d.toExponential(2)})`);
      });
      // psych's table, to its optimiser's accuracy (5e-3 of the scale of each value)
      const rows = e.results as Record<string, string[]>;
      for (const row of r.results) {
        const w = rows[row.type]!.map(num);
        const got = [row.ICC, row.F, row.df1, row.df2, row.pValue, row.lower, row.upper];
        got.forEach((g, i) => {
          if (i === 2 || i === 3) {
            if (g !== w[i]) failures.push(`#${index} ${row.type} df ${g} / ${w[i]}`);
            return;
          }
          const d = rel(g, w[i]!, i === 1 ? 1 : i === 4 ? 1e-3 : 1);
          worstPsych = Math.max(worstPsych, d);
          if (!(d <= 5e-3)) failures.push(`#${index} ${row.type}[${i}]: ${g} / psych ${w[i]} (${d.toExponential(2)})`);
        });
      }
      expect(r.n).toBe(num(e["n.obs"] as string));
      expect(r.k).toBe(num(e["n.judge"] as string));
    });
    console.log(`iccMissing: ${fixture.cases.length} cases; largest difference from the tight fit ${worstRef.toExponential(1)}, from psych ${worstPsych.toExponential(1)}`);
    expect(failures, failures.slice(0, 30).join("\n")).toHaveLength(0);
  });

  it("gives the closed form with complete data, and does not depend on the units or a common offset", () => {
    const sf = [[9, 2, 5, 8], [6, 1, 3, 2], [8, 4, 6, 8], [7, 1, 2, 6], [10, 5, 6, 9], [6, 2, 4, 7]];
    const m = sf.map((r) => [...r]);
    m[1]![2] = NaN;
    const base = ICC(m);
    for (const c of [2 ** -600, 1e-150, 1e150, 2 ** 600]) {
      const r = ICC(m.map((row) => row.map((v) => v * c)));
      r.results.forEach((row, i) => {
        expect(rel(row.ICC, base.results[i]!.ICC, 1e-3)).toBeLessThan(1e-7);
        expect(rel(row.lower, base.results[i]!.lower, 1e-3)).toBeLessThan(1e-7);
      });
      expect(rel(r.variances!.residual, base.variances!.residual * c * c)).toBeLessThan(1e-7);
    }
    const off = ICC(m.map((row) => row.map((v) => v + 1e6)));
    off.results.forEach((row, i) => expect(rel(row.ICC, base.results[i]!.ICC, 1e-3)).toBeLessThan(1e-6));
    // the numerical REML of complete data equals the closed form (a missing rating that is then filled with its
    // own value: the same data)
    const complete = ICC(sf);
    const viaReml = ICC([...sf, [NaN, NaN, NaN, NaN]]);
    // (the extra empty row changes n in psych's mean squares, not the components)
    expect(rel(viaReml.variances!.subject, complete.variances!.subject)).toBeLessThan(1e-7);
    expect(rel(viaReml.variances!.rater, complete.variances!.rater)).toBeLessThan(1e-7);
    expect(rel(viaReml.variances!.residual, complete.variances!.residual)).toBeLessThan(1e-7);
  });

  it("rejects what has no estimate, and is fast for a large table", () => {
    const sf = [[9, 2, 5, 8], [6, 1, 3, 2], [8, 4, 6, 8]];
    const m = sf.map((r) => [...r]);
    m[0]![0] = NaN;
    expect(() => ICC(m, { lmer: false })).toThrow(RangeError);
    expect(() => ICC([[1, NaN], [NaN, 2]])).toThrow(RangeError);
    expect(() => ICC([[3, NaN], [3, 3], [NaN, 3]])).toThrow(RangeError);
    expect(() => ICC([[1, Infinity], [NaN, 2], [3, 4]])).toThrow(RangeError);
    // 300 subjects × 8 raters with 10% missing
    const big = Array.from({ length: 300 }, (_, i) =>
      Array.from({ length: 8 }, (_, j) => ((i * 7 + j * 13) % 11 === 0 ? NaN : Math.sin(i) * 3 + j * 0.2 + Math.cos(i * j))),
    );
    const t = performance.now();
    const r = ICC(big);
    expect(r.results[1]!.ICC).toBeGreaterThan(0);
    noteTime(performance.now() - t, 5000);
  });
});
