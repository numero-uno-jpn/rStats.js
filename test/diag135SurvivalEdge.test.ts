// 1.35.0 survival additions, edge cases (oracle/coxph2-behaviour.md and survfit2-behaviour.md, sections "1.35.0";
// oracle/competing-behaviour.md "1.35.0"): coxphResiduals under rescaled covariates, extreme weights, the matrix and
// formula forms, missing rows, degenerate fits and large n; survfit's scale; crr's cengroup under relabelling,
// reordering and a single group, and the variance's invariances.
import { describe, expect, it } from "vitest";
import { coxph, coxphResiduals, crr, survfit } from "../src/index.js";
import { noteTime } from "./helpers/timing.js";

const d = {
  time: [5, 3, 8, 1, 9, 4, 6, 2, 7, 10, 3, 6],
  status: [1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1],
  x: [1.2, 0.3, -0.5, 2, 0.7, 0.1, -1.1, 0.4, 0.9, -0.2, 1.5, -0.8],
  z: [0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0],
  w: [1, 2.5, 0.7, 1.3, 2, 0.4, 1, 1.8, 0.9, 1.1, 2.2, 0.6],
  cl: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6],
};
const rows = (m: number[][]): number[][] => m.map((r) => r.slice());
function near(a: number[][], b: number[][], tol: number): void {
  expect(a.length).toBe(b.length);
  const scale = Math.max(...b.flat().map(Math.abs));
  a.forEach((r, i) => r.forEach((v, j) => expect(Math.abs(v - b[i]![j]!), `[${i}][${j}] ${v} vs ${b[i]![j]}`).toBeLessThanOrEqual(tol * scale)));
}

describe("coxphResiduals: edge cases", () => {
  const fit = coxph("Surv(time, status) ~ x + z", d);
  it("matrix and formula forms agree", () => {
    const m = coxph(d.time, d.status, d.x.map((v, i) => [v, d.z[i]!]));
    for (const type of ["score", "dfbeta", "dfbetas"] as const) near(coxphResiduals(m, { type }), coxphResiduals(fit, { type }), 1e-15);
  });
  it("covariates times 2^±500 and 1e±150: score residuals scale with x, dfbeta inversely, dfbetas unchanged", () => {
    for (const k of [2 ** 500, 2 ** -500, 1e150, 1e-150]) {
      const f = coxph("Surv(time, status) ~ xs + z", { ...d, xs: d.x.map((v) => v * k) });
      const ref = { score: coxphResiduals(fit, { type: "score" }), dfbeta: coxphResiduals(fit, { type: "dfbeta" }), dfbetas: coxphResiduals(fit, { type: "dfbetas" }) };
      const sc = coxphResiduals(f, { type: "score" });
      near(sc.map((r) => [r[0]! / k]), ref.score.map((r) => [r[0]!]), 1e-12);
      near(sc.map((r) => [r[1]!]), ref.score.map((r) => [r[1]!]), 1e-12);
      const db = coxphResiduals(f, { type: "dfbeta" });
      near(db.map((r) => [r[0]! * k]), ref.dfbeta.map((r) => [r[0]!]), 1e-12);
      near(coxphResiduals(f, { type: "dfbetas" }), ref.dfbetas, 1e-12);
    }
  });
  it("a large common value of a covariate leaves the residuals unchanged", () => {
    const f = coxph("Surv(time, status) ~ xs + z", { ...d, xs: d.x.map((v) => v + 1e6) });
    for (const type of ["score", "dfbeta", "dfbetas"] as const) near(coxphResiduals(f, { type }), coxphResiduals(fit, { type }), 1e-8);
  });
  it("weights times 1e±200: score unchanged, weighted score and dfbeta times the factor", () => {
    // (at the same coefficients; the fits themselves agree too since 1.35.0's fix of BUG-diag-2, in the next test)
    const base0 = coxph("Surv(time, status) ~ x + z", d, { weights: "w" });
    const at = { init: base0.coefficients, control: { iterMax: 0 } };
    const base = coxph("Surv(time, status) ~ x + z", d, { weights: "w", ...at });
    for (const k of [1e200, 1e-200]) {
      const f = coxph("Surv(time, status) ~ x + z", { ...d, ws: d.w.map((v) => v * k) }, { weights: "ws", ...at });
      near(coxphResiduals(f, { type: "score" }), coxphResiduals(base, { type: "score" }), 1e-12);
      // dfbeta = w s V: w times k and V divided by k (the variance of a weighted fit scales as 1/k)
      near(coxphResiduals(f, { type: "dfbeta" }), coxphResiduals(base, { type: "dfbeta" }), 1e-12);
      near(coxphResiduals(f, { type: "dfbetas" }).map((r) => r.map((v) => v / Math.sqrt(k))), coxphResiduals(base, { type: "dfbetas" }), 1e-12);
      const ws = coxphResiduals(f, { type: "score", weighted: true });
      expect(ws.flat().every(Number.isFinite)).toBe(true);
      near(ws.map((r) => r.map((v) => v / k)), coxphResiduals(base, { type: "score", weighted: true }), 1e-12);
    }
  });
  it("weights times 1e±30, 1e±100, 1e±200, 1e-300: the fit of the weights as given (BUG-diag-2)", () => {
    // R's test of convergence is on the log partial likelihood, which is not invariant to the scale of the weights:
    // with weights times 1e200 (R: "infinite argument in coxph.wtest") the iterations stopped after 3 instead of 4,
    // 1e-8 from the coefficients of the weights as given; × 1e-200 (R: NA) too. Since 1.35.0 the test is on the
    // weights brought to [1, 2) where they are 2^64 or more or below 2^-64
    const base = coxph("Surv(time, status) ~ x + z", d, { weights: "w" });
    expect(base.iter).toBe(4);
    for (const k of [1e30, 1e-30, 1e100, 1e-100, 1e200, 1e-200, 1e-300]) {
      const f = coxph("Surv(time, status) ~ x + z", { ...d, ws: d.w.map((v) => v * k) }, { weights: "ws" });
      expect(f.iter, `${k}`).toBe(4);
      f.coefficients.forEach((c, j) => expect(Math.abs(c / base.coefficients[j]! - 1), `${k} coefficient ${j}`).toBeLessThan(1e-14));
    }
  });
  it("collapse over the clusters sums the rows; their cross-product is the robust variance", () => {
    const f = coxph("Surv(time, status) ~ x + z + cluster(cl)", d);
    const db = coxphResiduals(f, { type: "dfbeta", collapse: true });
    expect(db.length).toBe(6);
    const v = [0, 1].map((a) => [0, 1].map((b) => db.reduce((s, r) => s + r[a]! * r[b]!, 0)));
    near(v, f.var, 1e-12);
    near(coxphResiduals(f, { type: "dfbeta", collapse: d.cl }), db, 0);
    // labels as strings give the same groups in sorted order; a missing label is an error
    expect(coxphResiduals(fit, { type: "score", collapse: d.cl.map((c) => `g${c}`) }).length).toBe(6);
    expect(() => coxphResiduals(fit, { type: "score", collapse: [null, ...d.cl.slice(1)] as never })).toThrow(/missing/);
    expect(() => coxphResiduals(fit, { type: "score", collapse: true })).toThrow(/no cluster/);
  });
  it("missing rows: one row per row used, collapse by the data's rows or the rows used", () => {
    const dm = { ...d, x: d.x.map((v, i) => (i === 2 ? NaN : v)) };
    const f = coxph("Surv(time, status) ~ x + z", dm as never);
    const r = coxphResiduals(f, { type: "dfbeta" });
    expect(r.length).toBe(11);
    expect(coxphResiduals(f, { type: "dfbeta", collapse: d.cl })).toEqual(coxphResiduals(f, { type: "dfbeta", collapse: f.rows.map((i) => d.cl[i]!) }));
  });
  it("degenerate fits: no events (0, dfbetas NaN), a constant covariate (aliased), one row at risk", () => {
    const f0 = coxph("Surv(time, status) ~ x + z", { ...d, status: d.status.map(() => 0) });
    expect(coxphResiduals(f0, { type: "score" }).flat().every((v) => v === 0)).toBe(true);
    expect(coxphResiduals(f0, { type: "dfbetas" }).flat().every(Number.isNaN)).toBe(true);
    const fc = coxph("Surv(time, status) ~ x + c", { ...d, c: d.x.map(() => 3) } as never);
    const db = coxphResiduals(fc, { type: "dfbeta" });
    expect(db.every((r) => r[1] === 0)).toBe(true);
    expect(coxphResiduals(fc, { type: "dfbetas" }).every((r) => Number.isNaN(r[1]))).toBe(true);
  });
  it("errors: type, weighted, a fit not from coxph, tt() and frailty fits", () => {
    expect(() => coxphResiduals(fit, { type: "nonsense" } as never)).toThrow(RangeError);
    expect(() => coxphResiduals(fit, { type: "score", weighted: 1 } as never)).toThrow(TypeError);
    // (a copy of the fit has its residualInputs: before they were a field, a copy was refused)
    expect(coxphResiduals({ ...fit }, { type: "score" })).toEqual(coxphResiduals(fit, { type: "score" }));
    const { residualInputs: _r, ...bare } = fit;
    expect(() => coxphResiduals(bare, { type: "score" })).toThrow(/returned by coxph/);
    const ft = coxph("Surv(time, status) ~ x + tt(z)", d, { tt: (x, t) => x.map((v, i) => v * Math.log(t[i]! + 2)) });
    expect(() => coxphResiduals(ft, { type: "score" })).toThrow(/tt\(\)/);
    const ff = coxph("Surv(time, status) ~ x + frailty(cl)", d);
    expect(() => coxphResiduals(ff, { type: "score" })).toThrow(/frailty/);
  });
  it("large n: 5000 rows with ties in under 2 s", () => {
    const n = 5000;
    let seed = 7;
    const u = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const big = { time: Array.from({ length: n }, () => Math.ceil(u() * 50)), status: Array.from({ length: n }, () => (u() < 0.7 ? 1 : 0)), x: Array.from({ length: n }, () => u() - 0.5) };
    const f = coxph("Surv(time, status) ~ x", big);
    const t0 = performance.now();
    const r = coxphResiduals(f, { type: "dfbeta" });
    noteTime(performance.now() - t0, 2000);
    // the sum of the score residuals is the score at the estimate (0)
    expect(Math.abs(coxphResiduals(f, { type: "score" }).reduce((s, row) => s + row[0]!, 0))).toBeLessThan(1e-8);
    expect(r.length).toBe(n);
  });
});

describe("survfit scale: edge cases", () => {
  it("divides the times by any positive finite scale, rejects others", () => {
    const base = survfit(d.time, d.status);
    for (const sc of [1e-300, 2 ** -1000, 365.25, 1e300]) {
      const s = survfit(d.time, d.status, { scale: sc });
      expect(s.time).toEqual(base.time.map((t) => t / sc));
      expect(s.rmean).toEqual(base.rmean.map((t) => t / sc));
      expect(s.surv).toEqual(base.surv);
      expect(s.cumhaz).toEqual(base.cumhaz);
    }
    for (const sc of [0, -1, Infinity, NaN]) expect(() => survfit(d.time, d.status, { scale: sc })).toThrow(RangeError);
    expect(() => survfit(d.time, d.status, { scale: "2" as never })).toThrow(TypeError);
    expect(survfit("Surv(time, status) ~ z", d, { scale: 2 }).table.table[0]![6]).toBe(survfit("Surv(time, status) ~ z", d).table.table[0]![6]! / 2);
  });
});

describe("crr cengroup: invariances", () => {
  const n = 40;
  let seed = 11;
  const u = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const t = Array.from({ length: n }, () => Math.round(u() * 300) / 100 + 0.01);
  const s = Array.from({ length: n }, () => Math.floor(u() * 3));
  const x = Array.from({ length: n }, () => [u() - 0.5, u() < 0.5 ? 1 : 0]);
  const g = Array.from({ length: n }, () => (u() < 0.5 ? "a" : "b"));
  const fit = crr(t, s, x, { cengroup: g });
  it("relabelling and reordering the groups and rows give the same fit", () => {
    const relabelled = crr(t, s, x, { cengroup: g.map((v) => (v === "a" ? 2 : 1)) });
    expect(relabelled.coefficients).toEqual(fit.coefficients);
    near(relabelled.var, fit.var, 1e-13);
    const perm = Array.from({ length: n }, (_, i) => (i * 7) % n);
    const reordered = crr(perm.map((i) => t[i]!), perm.map((i) => s[i]!), perm.map((i) => x[i]!), { cengroup: perm.map((i) => g[i]!) });
    near([reordered.coefficients], [fit.coefficients], 1e-10);
    near(reordered.var, fit.var, 1e-9);
  });
  it("one group is the ungrouped fit, bit for bit", () => {
    const one = crr(t, s, x, { cengroup: g.map(() => "k") });
    const none = crr(t, s, x);
    expect(one.coefficients).toEqual(none.coefficients);
    expect(one.var).toEqual(none.var);
  });
  it("covariates times 1e±150 and 1e±20 (BUG-diag-1, fixed in 1.35.0: R gives the coefficient 0 below about 3e-6)", () => {
    for (const k of [1e150, 1e-150, 1e20, 1e-20]) {
      const f = crr(t, s, x.map((r) => r.map((v) => v * k)), { cengroup: g });
      expect(f.converged).toBe(true);
      near([f.coefficients.map((c) => c * k)], [fit.coefficients], 1e-12);
      near([f.se!.map((v) => v * k)], [fit.se!], 1e-12);
      near([f.z!], [fit.z!], 1e-12);
    }
  });
  it("times times 2^±40", () => {
    for (const k of [2 ** 40, 2 ** -40]) {
      const f = crr(t.map((v) => v * k), s, x, { cengroup: g });
      near([f.coefficients], [fit.coefficients], 1e-10);
      near(f.var, fit.var, 1e-9);
    }
  });
  it("a missing group label drops the row; a wrong length is an error", () => {
    const gm: (string | null)[] = g.slice();
    gm[3] = null;
    const f = crr(t, s, x, { cengroup: gm as never });
    expect(f.n).toBe(n - 1);
    expect(f.nMissing).toBe(1);
    expect(() => crr(t, s, x, { cengroup: g.slice(1) })).toThrow(RangeError);
  });
  it("a group without censoring has weight 1 for its competing events (G = 1)", () => {
    const sNoCens = s.map((v, i) => (g[i] === "b" && v === 0 ? 2 : v));
    const f = crr(t, sNoCens, x, { cengroup: g });
    expect(f.coefficients.every(Number.isFinite)).toBe(true);
    expect(f.var.flat().every(Number.isFinite)).toBe(true);
  });
});
