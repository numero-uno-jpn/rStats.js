// ph2single (exact single-stage phase II designs, 1.35.0) against clinfun's ph2single (oracle/ph2single.R,
// oracle/samplesize-behaviour.md section "1.35.0"): the same designs (n, r) in R's order, the type II errors within
// 1e-13 of R's and the type I errors within 1e-13 of R's or of the reference (the binomial upper tail; R's 1 − pbinom
// loses digits at small errors: 4e-13 relative at 9e-5).
import { describe, expect, it } from "vitest";
import { ph2single } from "../src/index.js";
import { loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";
import { noteTime } from "./helpers/timing.js";

const fixture = loadAnovaFixture("ph2single");
const close = (a: number, e: number, tol = 1e-13): boolean => Math.abs(a - e) <= tol * Math.abs(e);

describe("ph2single against R's clinfun::ph2single", () => {
  fixture.cases.forEach((c, index) => {
    it(`#${index}`, () => {
      const a = c.args as Record<string, string>;
      const e = c.expected as Record<string, string[]>;
      const ref = c.reference as Record<string, string[]>;
      const r = ph2single(num(a.pu!), num(a.pa!), num(a.ep1!), num(a.ep2!), a.nsoln === undefined ? {} : { nsoln: num(a.nsoln) });
      expect(r.designs.map((d) => [d.n, d.r])).toEqual(e.n!.map((n, i) => [num(n), num(e.r![i]!)]));
      r.designs.forEach((d, i) => {
        expect(close(d.typeIIError, num(e.typeII![i]!)), `typeII[${i}] ${d.typeIIError} vs ${e.typeII![i]}`).toBe(true);
        const t1 = d.typeIError;
        expect(close(t1, num(e.typeI![i]!)) || close(t1, num(ref.typeI![i]!)) || (t1 === 0 && num(e.typeI![i]!) === 0), `typeI[${i}] ${t1} vs ${e.typeI![i]}`).toBe(true);
      });
      expect(r.warnings).toEqual([]);
    });
  });
  it("errors and limits", () => {
    expect(() => ph2single(0.4, 0.2, 0.1, 0.1)).toThrow(/below/);
    expect(() => ph2single(0.2, 0.4, 0, 0.1)).toThrow(RangeError);
    expect(() => ph2single(0.2, 0.21, 0.05, 0.1, { nmax: 100 })).toThrow(/no design/);
    expect(ph2single(0.2, 0.4, 0.1, 0.1, { nsoln: 3, nmax: 39 }).warnings).toEqual(["only 2 designs with n at most 39"]);
    const t0 = performance.now();
    expect(ph2single(0.2, 0.21, 0.05, 0.1, { nsoln: 2, nmax: 20000 }).designs.length).toBe(2);
    noteTime(performance.now() - t0, 3000);
  });
});
