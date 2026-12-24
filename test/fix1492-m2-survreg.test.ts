import { describe, expect, it } from "vitest";
import { survreg, survregPredict, type SurvregPredictionResult } from "../src/index.js";

// A product term with a covariate far from 0 is the same model as at the origin: x * z with x + c has
// b(z) - c * b(x:z), b(1) - c * b(x), and the same b(x), b(x:z), likelihood and predictions.
let u = 7;
const next = (): number => ((u = (u * 48271) % 2147483647) / 2147483647);
const n = 90;
const x = Array.from({ length: n }, () => Math.round((30 + 8 * (next() - 0.5) * 3) * 10) / 10);
const z = Array.from({ length: n }, (_, i) => i % 3 === 0 ? 1 : 0);
const time = x.map((v, i) => Math.round(Math.exp(1 + 0.03 * v + 0.5 * z[i]! - 0.01 * v * z[i]! + 0.6 * Math.log(-Math.log(next()))) * 100) / 100 + 0.01);
const status = x.map((_, i) => (i % 7 === 3 ? 0 : 1));

const fit = (c: number) => survreg("Surv(t, s) ~ x * z", { t: time, s: status, x: x.map((v) => v + c), z });

describe("survreg: x * z with x far from 0", () => {
  const base = fit(0);
  it.each([45000, -20000, 2.46e6])("x + %d is the fit of x", (c) => {
    const far = fit(c);
    const [a0, ax, az, axz] = base.coefficients as [number, number, number, number];
    const want = [a0 - c * ax, ax, az - c * axz, axz];
    far.coefficients.forEach((v, j) => expect(v / want[j]!).toBeCloseTo(1, 5));
    expect(far.loglik[1]).toBeCloseTo(base.loglik[1]!, 6);
    far.linearPredictors.forEach((v, i) => expect(v).toBeCloseTo(base.linearPredictors[i]!, 5));
    expect(far.se[1]! / base.se[1]!).toBeCloseTo(1, 4);
    expect(far.se[3]! / base.se[3]!).toBeCloseTo(1, 4);
  });
  it("predicts new rows as at the origin, with standard errors", () => {
    const at = (c: number) =>
      survregPredict(fit(c), { newX: [[25 + c, 0, 0], [35 + c, 1, 35 + c]], type: "lp", seFit: true }) as SurvregPredictionResult;
    const a = at(0),
      b = at(45000);
    (b.fit as number[]).forEach((v, i) => expect(v).toBeCloseTo((a.fit as number[])[i]!, 5));
    (b.seFit as number[]).forEach((v, i) => expect(v / (a.seFit as number[])[i]!).toBeCloseTo(1, 3));
  });
});

describe("survreg: x * z with a narrow x far from 0", () => {
  let w = 5;
  const R = (): number => (w = (w * 16807) % 2147483647) / 2147483647;
  const c = Array.from({ length: n }, () => Math.round(100 * R()) / 100),
    g = c.map((_, i) => i % 2);
  const t = c.map((v, i) => Math.ceil(-Math.log(R()) * 20 * Math.exp(-2 * v + g[i]! * v)));
  const e = c.map(() => (R() < 0.8 ? 1 : 0));
  const at = (k: number) => survreg("Surv(t, e) ~ c * z", { t, e, z: g, c: c.map((v) => v + k) });
  it("keeps the product at c + 45000", () => {
    const a = at(0),
      b = at(45000);
    expect(b.coefficients.every(Number.isFinite)).toBe(true);
    expect(b.coefficients[3]! / a.coefficients[3]!).toBeCloseTo(1, 5);
    expect(b.loglik[1]).toBeCloseTo(a.loglik[1]!, 6);
    const nd = (k: number) => ({ c: [0.7 + k, 0.2 + k], z: [1, 0] });
    const pa = survregPredict(a, { newX: nd(0).c.map((v, i) => [v, nd(0).z[i]!, v * nd(0).z[i]!]) }) as number[];
    const pb = survregPredict(b, { newX: nd(45000).c.map((v, i) => [v, nd(0).z[i]!, v * nd(0).z[i]!]) }) as number[];
    pb.forEach((v, i) => expect(v / pa[i]!).toBeCloseTo(1, 5));
  });
});
