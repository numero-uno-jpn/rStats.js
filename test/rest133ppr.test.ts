// 1.33.0: ppr (projection pursuit regression) from Friedman's SMART with rStats.js's smoothers: properties, and gof
// within a few per cent of R's on smooth data without ties (Decisions 13; R's SMART is extremely sensitive to the data's
// order and ties: experiments/rest133-log.md section 5). R's values: experiments/rest133-ppr.json.
import { describe, expect, it } from "vitest";
import { ppr, pprPredict } from "../src/entries/smoothing.js";
import { experimentR } from "./helpers/experimentFixture.js";

const load = (n: string): Record<string, any> => experimentR(n);
const R = load("rest133-ppr"), rock = load("rest133-rock");
const sd = R.sim_data as Record<string, number[]>;
const X = sd.x1!.map((_, i) => [sd.x1![i]!, sd.x2![i]!, sd.x3![i]!, sd.x4![i]!]);
const y = sd.y!;
const rel = (a: number, b: number): number => Math.abs(a / b - 1);

describe("ppr on R's simulated data (no ties)", () => {
  it("one and two terms: gof within 5 % of R's, the first direction within 0.1", () => {
    const f1 = ppr(X, y, { nterms: 1, maxTerms: 3 });
    expect(rel(f1.gof, R.sim_nt1.gof)).toBeLessThan(0.05);
    f1.alpha.forEach((row, j) => expect(Math.abs(Math.abs(row[0]!) - Math.abs(R.sim_nt1.alpha[j]))).toBeLessThan(0.1));
    const f2 = ppr(X, y, { nterms: 2, maxTerms: 4 });
    expect(rel(f2.gof, R.sim_nt2.gof)).toBeLessThan(0.05);
    expect(f2.gofn[0]).toBe(0);
    expect(f2.gofn.slice(1).every((v, i, a) => i === 0 || v <= a[i - 1]! * 1.05)).toBe(true);
  });
  it("splines with df 6: gof within 1 % of R's", () => {
    const f = ppr(X, y, { nterms: 2, maxTerms: 4, smMethod: "spline", df: 6 });
    expect(rel(f.gof, R.sim_spline.gof)).toBeLessThan(0.01);
    f.edf.forEach((v) => expect(Math.abs(v - 6)).toBeLessThan(0.05));
  });
  it("the structure: yb, ys, unit directions, fitted = yb + sum beta f, gof the weighted RSS, predictions", () => {
    const f = ppr(X, y, { nterms: 2, maxTerms: 3 });
    expect(rel(f.yb, R.sim_nt2.yb)).toBeLessThan(1e-12);
    expect(rel(f.ys, R.sim_nt2.ys)).toBeLessThan(1e-12);
    for (let k = 0; k < 2; k++) expect(Math.abs(f.alpha.reduce((a, r) => a + r[k]! ** 2, 0) - 1)).toBeLessThan(1e-12);
    expect(rel(f.gof, f.residuals.reduce((a, v) => a + v * v, 0))).toBeLessThan(1e-12);
    const p = pprPredict(f, X);
    p.forEach((v, i) => expect(Math.abs(v - f.fitted[i]!)).toBeLessThan(1e-9));
  });
  it("beta in the unit of the response, as R's; betaScale: \"standardized\" as up to 1.52.2 (1.52.3)", () => {
    const f = ppr(X, y, { nterms: 2, maxTerms: 3 }), old = ppr(X, y, { nterms: 2, maxTerms: 3, betaScale: "standardized" });
    expect([f.betaScale, old.betaScale]).toEqual(["response", "standardized"]);
    f.beta.forEach((b, k) => expect(rel(b, f.ys * old.beta[k]!)).toBeLessThan(1e-14));
    expect(f.fitted).toEqual(old.fitted);
    // y times 10: beta times 10 (experiments/fuzz-judge-1523/ppr-beta.R: 3.8812382 and 38.812382 on rock); the standardised one stays
    const g = ppr(X, y.map((v) => 10 * v), { nterms: 2, maxTerms: 3 });
    g.beta.forEach((b, k) => expect(rel(b, 10 * f.beta[k]!)).toBeLessThan(1e-9));
    // predictions: the same of both, and of a fit saved by an earlier version (no betaScale)
    const saved = JSON.parse(JSON.stringify(old)) as typeof old;
    delete saved.betaScale;
    const p = pprPredict(f, X), q = pprPredict(old, X), s = pprPredict(saved, X);
    p.forEach((v, i) => expect(rel(v, q[i]!)).toBeLessThan(1e-12));
    expect(s).toEqual(q);
    expect(() => ppr(X, y, { nterms: 1, betaScale: "x" as never })).toThrow("betaScale");
  });
  it("beta against R's on smooth data (the fits agree roughly)", () => {
    const f = ppr(X, y, { nterms: 2, maxTerms: 3 });
    const size = (b: readonly number[]): number[] => b.map(Math.abs).sort((a, c) => c - a);
    size(f.beta).forEach((b, k) => expect(rel(b, size(R.sim_nt2.beta)[k]!)).toBeLessThan(0.1));
  });
  it("invariances: x scaled (the same fit), y scaled (gof by c^2) and weights scaled", () => {
    const a = ppr(X, y, { nterms: 1 });
    const b = ppr(X.map((r) => r.map((v) => v * 1e8)), y, { nterms: 1 });
    expect(rel(b.gof, a.gof)).toBeLessThan(1e-6);
    const c = ppr(X, y.map((v) => v * 1e-8), { nterms: 1 });
    expect(rel(c.gof, a.gof * 1e-16)).toBeLessThan(1e-6);
    const d = ppr(X, y, { nterms: 1, weights: y.map(() => 2) });
    expect(rel(d.gof, a.gof)).toBeLessThan(1e-12);
  });
});

describe("ppr on rock (ties; R's own fit moves by 40 % with the row order)", () => {
  it("the formula interface; gof within the range of R's fits under row orders", () => {
    const d = { lperm: rock.perm.map(Math.log), area1: rock.area.map((v: number) => v / 10000), peri1: rock.peri.map((v: number) => v / 10000), shape: rock.shape };
    const f = ppr("lperm ~ area1 + peri1 + shape", d, { nterms: 2, maxTerms: 5 });
    expect(f.xNames).toEqual(["area1", "peri1", "shape"]);
    expect(f.gof).toBeGreaterThan(0.5 * R.rock.gof);
    expect(f.gof).toBeLessThan(2 * R.rock.gof);
    expect(f.gofn.length).toBe(5);
  });
});

describe("edge cases and errors (R's behaviour where it is defined)", () => {
  it("a constant response, too few cases; errors", () => {
    const c = ppr(X, y.map(() => 3), { nterms: 1 });
    expect(c.gof).toBe(0);
    expect(c.alpha.flat().every((v) => v === 0)).toBe(true);
    expect(ppr(X.slice(0, 4), y.slice(0, 4), { nterms: 1 }).gof).toBe(0);
    expect(() => ppr(X, y, { nterms: 0 })).toThrow(/nterms/);
    expect(() => ppr(X, y, { nterms: 3, maxTerms: 2 })).toThrow(/max.terms/);
    expect(() => ppr(X, y.map((v, i) => (i === 3 ? NaN : v)), { nterms: 1 })).toThrow(/missing/);
    expect(() => ppr(X, y, { nterms: 1, weights: [1, 2] })).toThrow(/weights/);
  });
});
