import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rq, rqSummary } from "../src/models/rq.js";
import { setSeed } from "../src/random/rng.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/w148b7rq.json", import.meta.url), "utf8"));
const data = { y: fx.data.map((r: { y: number }) => r.y), x1: fx.data.map((r: { x1: number }) => r.x1), x2: fx.data.map((r: { x2: number }) => r.x2) };

describe("rqSummary se = ker and boot (1.48.0 B7)", () => {
  for (const tau of [0.5, 0.25, 0.9]) {
    const ref = fx[String(tau)];
    const fit = rq("y ~ x1 + x2", data, { tau });
    const check = (s: ReturnType<typeof rqSummary>, r: { coef: number[][]; cov: number[][] }, tol: number) => {
      s.coefficients.forEach((c, j) => {
        expect(c.stdError).toBeCloseTo(r.coef[j]![1]!, 0);
        expect(Math.abs(c.stdError / r.coef[j]![1]! - 1)).toBeLessThan(tol);
        expect(Math.abs(c.pValue - r.coef[j]![3]!)).toBeLessThan(tol * 10);
      });
      const cov = s.covariance![0]!;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) expect(Math.abs(cov[a]![b]! / r.cov[a]![b]! - 1)).toBeLessThan(tol * 10);
    };
    it(`ker tau ${tau}`, () => check(rqSummary(fit, { se: "ker", covariance: true }), ref.ker, 1e-8));
    it(`boot xy R = 50 tau ${tau}`, () => { setSeed(5); check(rqSummary(fit, { se: "boot", bsmethod: "xy", R: 50, covariance: true }), ref.boot, 1e-6); });
    it(`boot default R tau ${tau}`, () => { setSeed(7); check(rqSummary(fit, { se: "boot", covariance: true }), ref.bootDefault, 1e-6); });
  }
  it("rejects what is not supported", () => {
    const fit = rq("y ~ x1", data);
    expect(() => rqSummary(fit, { R: 10 })).toThrow(RangeError);
    expect(() => rqSummary(fit, { se: "boot", bsmethod: "wild" as "xy" })).toThrow(RangeError);
    expect(() => rqSummary(fit, { se: "iid" as "nid" })).toThrow(RangeError);
  });
});
