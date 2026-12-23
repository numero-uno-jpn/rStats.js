import { describe, expect, it } from "vitest";
import { metacum, metainf, metapropGlmm, rmaGlmm, rng } from "./helpers/p6.js";
import { logDensity, logIntegrated, logIntegratedWide, tableMargins, type TableMargins } from "../src/meta/noncentralHypergeometric.js";

/** The log integral by the trapezoid rule on 14 standard deviations of the random effect */
function trapezoid(m: TableMargins, eta: number, tau: number, n = 4000): number {
  const L = 14;
  const terms = Array.from({ length: n + 1 }, (_, i) => {
    const z = -L + (2 * L * i) / n;
    return logDensity(m, eta + tau * z).ll - (z * z) / 2;
  });
  const top = Math.max(...terms);
  return top + Math.log((terms.reduce((s, v) => s + Math.exp(v - top), 0) * 2 * L) / n / Math.sqrt(2 * Math.PI));
}

describe("M1: the conditional likelihood of rmaGlmm integrated over the random effect", () => {
  it("is that of the trapezoid rule in random tables", () => {
    const r = rng(41);
    let tables = 0;
    while (tables < 300) {
      const n1 = r.int(3, 90), n2 = r.int(3, 90);
      const a = Math.floor(r.u() * r.u() * (n1 + 1)), c = Math.floor(r.u() ** 3 * (n2 + 1));
      if (a + c === 0 || a + c === n1 + n2) continue;
      const m = tableMargins(a, n1 - a, c, n2 - c), eta = r.u() * 8 - 4, tau = [0.3, 1, 1.5, 3, 6][tables % 5]!;
      const truth = trapezoid(m, eta, tau);
      expect(Math.abs(logIntegratedWide(m, eta, tau) - truth)).toBeLessThan(1e-9);
      if (tau <= 1.5) expect(Math.abs(logIntegrated(m, eta, tau) - truth)).toBeLessThan(1e-8);
      tables++;
    }
  });

  it("a table whose Newton steps for the mode do not settle", () => {
    const m = tableMargins(8, 28, 8, 67);
    expect(logIntegrated(m, -2.44, 2.52)).toBeCloseTo(trapezoid(m, -2.44, 2.52), 5);
  });

  const review = { ai: [41, 11, 4, 70, 51, 38], bi: [5, 65, 33, 0, 9, 12], ci: [6, 8, 12, 12, 20, 10], di: [18, 17, 69, 41, 34, 48] };
  const negll = (d: typeof review, x: readonly number[] | undefined, par: readonly number[]): number =>
    -d.ai.reduce((s, a, i) => s + trapezoid(tableMargins(a, d.bi[i]!, d.ci[i]!, d.di[i]!), par[0]! + (x === undefined ? 0 : par[1]! * x[i]!), Math.sqrt(par[par.length - 1]!), 400), 0);

  it("the maximum and its curvature, by an independent quadrature", () => {
    const f = rmaGlmm({ measure: "OR", model: "CM.EL", ...review });
    // (the reviewer's search on a grid: -19.2312; the fit before: -19.4119)
    expect(f["fit.stats"].ll).toBeGreaterThan(-19.2312);
    const p = [f.beta[0]!, f.tau2];
    const at = (i: number, j: number): number => negll(review, undefined, [p[0]! + i * 0.01, p[1]! + j * 0.05]);
    expect(at(0, 0)).toBeCloseTo(-f["fit.stats"].ll, 8);
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]] as const) expect(at(i, j)).toBeGreaterThan(at(0, 0));
    const bb = (at(1, 0) - 2 * at(0, 0) + at(-1, 0)) / 0.01 ** 2, tt = (at(0, 1) - 2 * at(0, 0) + at(0, -1)) / 0.05 ** 2;
    const bt = (at(1, 1) - at(1, -1) - at(-1, 1) + at(-1, -1)) / (4 * 0.01 * 0.05);
    expect(f.se[0]).toBeCloseTo(Math.sqrt(tt / (bb * tt - bt * bt)), 3);
  });

  it("the slope and its standard error do not depend on the moderator's origin", () => {
    const d = { ai: [2, 9, 0, 5, 8, 6, 1, 5, 1], bi: [34, 53, 44, 66, 10, 41, 46, 69, 19], ci: [1, 0, 2, 2, 0, 0, 0, 0, 0], di: [40, 65, 75, 32, 63, 22, 69, 11, 12] };
    const x = [1.2852, -0.1825, -1.413, 0.8187, 2.0057, 0.5221, 0.4714, 1.2134, -2.2575];
    const [f, g] = [0, 10].map((s) => rmaGlmm({ measure: "OR", model: "CM.EL", ...d, mods: x.map((v) => v + s) }));
    expect(g!.beta[1]).toBeCloseTo(f!.beta[1]!, 4);
    expect(g!.se[1]).toBeCloseTo(f!.se[1]!, 4);
    expect(g!.beta[0]! + 10 * g!.beta[1]!).toBeCloseTo(f!.beta[0]!, 4);
    expect(g!.tau2).toBeCloseTo(f!.tau2, 3);
  });

  it("fits where fewer tables than coefficients lie inside their range, and names a separation", () => {
    const f = rmaGlmm({ measure: "OR", model: "CM.EL", method: "EE", ai: [0, 1, 3, 4, 0, 0, 0, 0], bi: [43, 61, 85, 35, 40, 29, 32, 67], ci: [0, 0, 0, 2, 4, 1, 0, 1], di: [12, 49, 35, 21, 66, 23, 31, 17], mods: [0.47, 0.19, 0.48, 1.61, -0.16, -0.35, 0.6, -1.8] });
    // one table inside its range fits any coefficients: nothing is left of the Wald statistic
    expect(f["QE.Wld"]).toBeCloseTo(0, 8);
    expect(f.beta[1]).toBeCloseTo(1.10398, 4);
    expect(() => rmaGlmm({ measure: "OR", model: "CM.EL", ai: [0, 2, 0, 3], bi: [20, 20, 20, 20], ci: [3, 0, 2, 0], di: [20, 20, 20, 20], mods: [1, 2, 1.5, 3] })).toThrow(/separate/);
  });
});

describe("M3: metapropGlmm, metacum and metainf with equal proportions", () => {
  it("the fit is the common-effect one, with tau2 0", () => {
    const f = metapropGlmm([3, 6, 9], [20, 40, 60]);
    // the logit of 0.15 and 1 / sqrt(N p (1 - p)), R's values (experiments/fix1492/P6/01-metaprop-equal.txt)
    expect(f["TE.random"]).toBeCloseTo(Math.log(0.15 / 0.85), 10);
    expect(f["seTE.random"]).toBeCloseTo(1 / Math.sqrt(120 * 0.15 * 0.85), 6);
    expect([f.tau2, f["TE.common"]]).toEqual([0, f["TE.random"]]);
  });

  it("each step is the direct fit of its studies", () => {
    for (const [x, n] of [[[3, 3, 3, 5], [20, 20, 20, 20]], [[1, 0, 0, 0, 0], [10, 12, 30, 40, 25]], [[0, 0, 3, 5, 2], [20, 20, 20, 30, 20]]] as const) {
      const m = metapropGlmm(x, n), cum = metacum(m, { pooled: "random" }), inf = metainf(m, { pooled: "random" });
      const rows = x.map((_, i) => i);
      const check = (step: number, of: { TE: number[]; tau2: number[] }, use: number[]): void => {
        const direct = metapropGlmm(use.map((i) => x[i]!), use.map((i) => n[i]!));
        expect(of.TE[step]).toBe(direct["TE.random"]);
        expect(of.tau2[step]).toBe(direct.tau2);
      };
      for (const i of rows) {
        if (i > 0) check(i, cum, rows.slice(0, i + 1));
        check(i, inf, rows.filter((j) => j !== i));
      }
    }
    // R's metacum of the first set
    const R = metacum(metapropGlmm([3, 3, 3, 5], [20, 20, 20, 20]), { pooled: "random" });
    [-1.734601055, -1.734601055, -1.734601055, -1.550597411].forEach((v, i) => expect(R.TE[i]).toBeCloseTo(v, 6));
  });
});
