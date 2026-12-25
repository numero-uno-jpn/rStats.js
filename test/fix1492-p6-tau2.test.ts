import { describe, expect, it } from "vitest";
import { metagen, predictRma, predictRmaMv, rma, rmaMv, robustRma, rng } from "./helpers/p6.js";
import { pWeightedChisq } from "../src/meta/genq.js";
import { pchisq } from "../src/distributions/chisq.js";
import { noteTime } from "./helpers/timing.js";

/** The (restricted) log-likelihood of tau2 with an intercept alone, up to a constant */
function logLik(y: readonly number[], v: readonly number[], t: number, reml: boolean): number {
  const w = v.map((z) => 1 / (z + t)), sw = w.reduce((a, b) => a + b, 0), mu = y.reduce((s, z, i) => s + w[i]! * z, 0) / sw;
  return 0.5 * (w.reduce((s, z) => s + Math.log(z), 0) - (reml ? Math.log(sw) : 0) - y.reduce((s, z, i) => s + w[i]! * (z - mu) ** 2, 0));
}
/** Its highest value on a fine grid */
function highest(y: readonly number[], v: readonly number[], reml: boolean): number {
  const low = 1e-3 * Math.min(...v), high = 10 * (Math.max(...v) + y.reduce((s, z) => s + (z - y[0]!) ** 2, 0));
  let top = logLik(y, v, 0, reml);
  for (let i = 0; i <= 1500; i++) top = Math.max(top, logLik(y, v, low * (high / low) ** (i / 1500), reml));
  return top;
}
const squares = (s: readonly number[]): number[] => s.map((z) => z * z);
const ids = (y: readonly number[]) => ({ random: "~ 1 | id", data: { id: y.map((_, i) => i + 1) } });

describe("M5, M6: the highest maximum of the likelihood in tau2", () => {
  const cases = [
    { name: "the maximum at 0", y: [0.3, 1.81, 0.3, 0.45], s: [0.18, 0.55, 0.03, 0.46], method: "REML", tau2: 0 },
    { name: "higher by 0.0038", y: [1.04, -0.03, 0.18, 0.51, 0.16, 0.24, -0.04, 0.45, 0.17, 0.57, -0.23], s: [0.66, 0.58, 0.24, 0.21, 0.32, 0.46, 1.19, 0.14, 0.05, 0.41, 0.21], method: "ML", tau2: 0.008873 },
  ] as const;
  for (const { name, y, s, method, tau2 } of cases) {
    it(`rma, metagen and rmaMv agree: ${name}`, () => {
      const v = squares(s);
      expect(rma(y, v, { method }).tau2).toBeCloseTo(tau2, 4);
      expect(metagen(y, s, { methodTau: method }).tau2).toBeCloseTo(tau2, 5);
      const mv = rmaMv(y, v, { ...ids(y), method });
      expect(mv.sigma2[0]).toBeCloseTo(tau2, 5);
      expect(mv.pval[0]).toBeCloseTo(metagen(y, s, { methodTau: method })["pval.random"], 6);
    });
  }

  it("a second maximum behind a dip next to 0", () => {
    const y = [0.82, 0.19, 0.19, 0.16, 0.62, 0.3], v = squares([0.25, 0.33, 0.26, 0.07, 0.43, 0.16]);
    for (const method of ["ML", "REML"] as const) {
      expect(logLik(y, v, rma(y, v, { method }).tau2, method === "REML")).toBeGreaterThan(highest(y, v, method === "REML") - 1e-5);
    }
  });

  it("no maximum is missed in random small sets of unequal precision, in any unit", () => {
    const r = rng(19);
    for (let set = 0; set < 400; set++) {
      const k = r.int(3, 11), unit = [1, 1e-3, 1e3][set % 3]!, reml = set % 2 === 0;
      const s = Array.from({ length: k }, () => Math.exp(-3 + 3.2 * r.u()) * unit), y = s.map((z) => 0.3 * unit + r.n() * Math.hypot(z, 0.1 * unit)), v = squares(s);
      const method = reml ? "REML" : "ML", top = highest(y, v, reml);
      const a = rma(y, v, { method }).tau2, b = rmaMv(y, v, { ...ids(y), method }).sigma2[0]!;
      expect(top - logLik(y, v, a, reml)).toBeLessThan(2e-5);
      expect(top - logLik(y, v, b, reml)).toBeLessThan(2e-5);
    }
  });

  it("the search ends for variances at the limits of the numbers", () => {
    for (const [y, v] of [[[1e150, 2e150, 4e150], [5e-324, 1e-310, 1e-320]], [[1, 2, 4], [5e-324, 1e-300, 1]], [[1e-160, 3e-160, 9e-160], [1e-320, 2e-320, 4e-320]]] as const) {
      const start = Date.now();
      let tau2 = 0;
      try { tau2 = rma(y, v).tau2; } catch (e) { expect((e as Error).message).not.toMatch(/array length/); }
      expect(tau2).toBeGreaterThanOrEqual(0);
      noteTime(Date.now() - start, 2000);
    }
  });

  it("rmaMv with several components is not below a grid of starts", () => {
    const r = rng(23), outcome = Array.from({ length: 18 }, (_, i) => ["a", "b"][i % 2]!), study = outcome.map((_, i) => `s${i >> 1}`), id = outcome.map((_, i) => i);
    for (let set = 0; set < 12; set++) {
      const v = outcome.map(() => Math.exp(-3 + r.n())), y = v.map((z, i) => r.n() * Math.sqrt(z + (i % 2 ? 0.5 : 0)));
      const data = { outcome, study, id };
      for (const model of [{ random: "~ outcome | study", struct: "DIAG" }, { random: "~ outcome | study", struct: "HCS" }, { random: ["~ 1 | study", "~ 1 | id"] }] as const) {
        const at = (control?: object): number => rmaMv(y, v, { ...(model as object), data, ...(control ? { control } : {}) })["fit.stats"].REML.ll;
        const free = at();
        for (const [p, q] of [[0.01, 0.01], [0.01, 1], [1, 0.01], [1, 1]]) expect(at("struct" in model ? { tau2Init: [p, q] } : { sigma2Init: [p, q] })).toBeLessThan(free + 1e-6);
      }
    }
  });
});

describe("M8, M10: the stop of the iteration", () => {
  // (the iteration stops at a change below 1e-5, at a different step in each unit: the estimates are the same as far as
  // the rule promises, a log-likelihood within 1e-5 of the maximum)
  it("the likelihood reached does not depend on the unit of the estimates", () => {
    const r = rng(31);
    for (let set = 0; set < 200; set++) {
      const k = r.int(5, 12), v = Array.from({ length: k }, () => Math.exp(-4 + 2 * r.u())), y = v.map((z) => r.n() * Math.sqrt(z + 0.1));
      const top = highest(y, v, true);
      for (const u of [1e-6, 1e-3, 1]) {
        const tau2 = rma(y.map((z) => z * u), v.map((z) => z * u * u)).tau2 / (u * u);
        expect(top - logLik(y, v, tau2, true)).toBeLessThan(2e-5);
      }
    }
  });

  it("a threshold given is metafor's rule: the stop at the first small change", () => {
    const y = [1e-3, 9e-3, -4e-3, 6e-3, 2e-3], v = [1e-6, 9e-6, 4e-6, 2e-6, 5e-6];
    const given = rma(y, v, { control: { threshold: 1e-5 } }).tau2;
    expect(logLik(y, v, rma(y, v).tau2, true)).toBeGreaterThanOrEqual(logLik(y, v, given, true));
  });

  it("control.maxiter of the default or more keeps the search that follows an iteration that cycles", () => {
    const r = rng(3);
    let slow = 0;
    for (let set = 0; set < 150000 && slow < 40; set++) {
      const k = r.int(3, 6), v = Array.from({ length: k }, () => Math.exp(-6 + 5 * r.u())), y = v.map((z) => r.n() * Math.sqrt(z + 0.05));
      try { rma(y, v, { control: { maxiter: 99 } }); } catch {
        slow++;
        const top = highest(y, v, true);
        for (const maxiter of [100, 1000]) expect(top - logLik(y, v, rma(y, v, { control: { maxiter } }).tau2, true)).toBeLessThan(2e-5);
      }
    }
    expect(slow).toBe(40);
  });
});

describe("M7: polynomials of a year", () => {
  const year = [1991, 1993, 1994, 1997, 2000, 2002, 2005, 2008, 2011, 2014, 2017, 2019], r = rng(8);
  const y = year.map((t) => 0.2 + 0.02 * (t - 2005) + 0.15 * r.n()), v = year.map(() => 0.01 + 0.02 * r.u()), cluster = year.map((_, i) => i >> 1);
  const powers = (origin: number, degree: number): number[][] => year.map((t) => Array.from({ length: degree }, (_, j) => (t - origin) ** (j + 1)));
  type Out = { pred: number | number[]; se: number | number[]; "ci.ub": number | number[]; QM: number };
  const kinds: Record<string, (mods: number[][]) => Out> = {
    rma: (mods) => { const f = rma(y, v, { mods }); return { ...predictRma(f, { newmods: mods }), QM: f.QM }; },
    "rma with weights": (mods) => { const f = rma(y, v, { mods, weights: v.map((_, i) => 1 + (i % 3)), test: "knha" }); return { ...predictRma(f, { newmods: mods }), QM: f.QM }; },
    rmaMv: (mods) => { const f = rmaMv(y, v, { mods, ...ids(y) }); return { ...predictRmaMv(f, { newmods: mods }), QM: f.QM }; },
    "rmaMv with CR2": (mods) => { const f = rmaMv(y, v, { mods, ...ids(y) }), robust = robustRma(f, cluster, { clubSandwich: true }); return { ...predictRmaMv(f, { newmods: mods, robust }), QM: robust.QM }; },
  };
  for (const [kind, of] of Object.entries(kinds)) for (const degree of [2, 3]) {
    it(`${kind}, degree ${degree}: the predictions and the test do not depend on the origin`, () => {
      const far = of(powers(0, degree)), near = of(powers(2005, degree));
      for (const key of ["pred", "se", "ci.ub"] as const) (near[key] as number[]).forEach((z, i) => expect((far[key] as number[])[i]! / z).toBeCloseTo(1, 7));
      expect(far.QM / near.QM).toBeCloseTo(1, 7);
    });
  }

  it("a copy of the fit predicts as the fit", () => {
    const mods = powers(0, 3), f = rmaMv(y, v, { mods, ...ids(y) }), copy = JSON.parse(JSON.stringify(f)) as typeof f;
    expect(predictRmaMv(copy).se).toEqual(predictRmaMv(f).se);
    expect(() => predictRmaMv(f, { robust: { ...robustRma(f, cluster) } })).toThrow(/not a copy/);
  });
});

describe("M9: a weighted sum of two chi-squares", () => {
  it("is the integral over the first of them", () => {
    // P(a X1 + X2 <= q) = 2 int phi(z) P(X2 <= q - a z^2) dz, with z = m sin(t)
    const direct = (q: number, a: number): number => {
      const n = 4000, m = Math.min(9, Math.sqrt(q / a));
      let s = 0;
      for (let i = 0; i < n; i++) {
        const t = (((i + 0.5) / n) * Math.PI) / 2, z = m * Math.sin(t);
        s += (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) * m * Math.cos(t) * (Math.PI / n) * (pchisq(q - a * z * z, 1) as number);
      }
      return s;
    };
    expect(pWeightedChisq(200, [0.001, 1])).toBeCloseTo(1, 12);
    for (const a of [1e-4, 1e-3, 3e-3]) for (const q of [0.01, 0.5, 1, 3, 10, 200]) expect(pWeightedChisq(q, [a, 1])).toBeCloseTo(direct(q, a), 9);
  });

  it("is the chi-square of the large weights as the small one vanishes", () => {
    for (const lam of [[1, 1, 1e-9], [1, 1, 1, 1, 1e-9]]) for (const q of [0.3, 2, 9]) expect(pWeightedChisq(q, lam)).toBeCloseTo(pchisq(q, lam.length - 1) as number, 8);
  });
});
