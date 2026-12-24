import { describe, expect, it } from "vitest";
import { bootTTOST, mcreg, setSeed } from "../src/index.js";
import { rq, rqSummary } from "../src/entries/regression.js";

// Data in whole numbers have standard errors that are exactly 0 where a resample has no spread; the same data in tenths
// or thirds have about 1e-17 there. The results in any unit must be those of the whole numbers, scaled.
const x = [6, 4, 5, 4, 5, 5, 4, 5, 5, 5];
const y = [5, 3, 4, 3, 4, 4, 3, 2, 4, 4];
const d = x.map((v, i) => v - y[i]!);
const two: [number[], number[]] = [[5, 5, 5, 6, 5], [4, 4, 4, 4, 3]];

const near = (a: number, b: number): void => {
  if (!Number.isFinite(b)) expect(a).toBe(b);
  else expect(Math.abs(a - b)).toBeLessThanOrEqual(1e-8 * (1 + Math.abs(b)));
};

describe("bootTTOST does not depend on the unit (O1)", () => {
  const cases = [
    { name: "paired", a: x, b: y as number[] | undefined, paired: true },
    { name: "one sample", a: d, b: undefined, paired: false },
    { name: "two samples", a: two[0], b: two[1], paired: false },
  ];
  // the same differences computed from values with decimals: not one floating-point number
  const forms = [1, 0.1, 1 / 3, 1e-6, 7];
  for (const c of cases) {
    for (const bootCi of ["stud", "basic", "perc"] as const) {
      it(`${c.name}, ${bootCi}`, () => {
        for (let seed = 1; seed <= 5; seed++) {
          const run = (u: number) => {
            setSeed(seed);
            const scale = (v: number[]) => v.map((w) => w * u);
            return bootTTOST(scale(c.a), c.b && scale(c.b), { paired: c.paired, eqb: u, bootCi });
          };
          const base = run(1);
          for (const u of forms.slice(1)) {
            const r = run(u);
            near(r.pValue, base.pValue);
            for (const j of [0, 1] as const) {
              near(r.raw.confInt[j] / u, base.raw.confInt[j]);
              near(r.smd.confInt[j], base.smd.confInt[j]);
            }
            near(r.raw.se / u, base.raw.se);
            near(r.smd.se, base.smd.se);
          }
        }
      });
    }
  }

  it("one sample of differences with rounding noise", () => {
    const u = x.map((v, i) => v / 10 - y[i]! / 10);
    setSeed(1);
    const r = bootTTOST(u, undefined, { eqb: 0.1 });
    setSeed(1);
    const w = bootTTOST(d, undefined, { eqb: 1 });
    near(r.raw.confInt[0] * 10, w.raw.confInt[0]);
    near(r.raw.confInt[1] * 10, w.raw.confInt[1]);
  });
});

// The same gap elsewhere: a standard error of 1e-17 from estimates that agree up to rounding
describe("bootstrap-t of mcreg does not depend on the unit (O1)", () => {
  const data: [number[], number[]][] = [
    [[1, 1, 1, 2, 2, 3, 3, 3, 4, 4], [2, 2, 2, 3, 3, 4, 4, 5, 5, 5]],
    [[1, 2, 3, 4, 5, 6], [3, 5, 7, 9, 11, 13.5]],
  ];
  const cases = [["Deming", "nestedbootstrap"], ["LinReg", "nestedbootstrap"], ["WDeming", "nestedbootstrap"], ["PaBa", "nestedbootstrap"], ["TS", "nestedbootstrap"], ["LinReg", "bootstrap"]] as const;
  for (const [methodReg, methodCi] of cases) {
    it(`${methodReg}, ${methodCi}`, () => {
      for (const [x, y] of data) {
        const run = (u: number): number[] | string => {
          try {
            const r = mcreg(x.map((v) => v * u), y.map((v) => v * u), { methodReg, methodCi, methodBootstrapCi: "tBoot", nsamples: 199, rngSeed: 1 });
            return [...r.slope.confInt, ...r.intercept.confInt.map((v) => v / u)];
          } catch (e) {
            return String(e);
          }
        };
        const base = run(1);
        for (const u of [0.1, 1 / 3]) {
          const r = run(u);
          if (typeof base === "string" || typeof r === "string") expect(r).toBe(base);
          else r.forEach((v, i) => near(v, base[i]!));
        }
      }
    });
  }
});

describe("rqSummary with se = boot on data on a line (O1)", () => {
  it("a standard error within rounding is 0", () => {
    const x = [1, 2, 3, 4, 5, 6, 7, 8];
    for (const u of [1, 0.1, 1 / 3]) {
      setSeed(1);
      const s = rqSummary(rq("y ~ x", { x, y: x.map((v) => (1 + 2 * v) * u) }), { se: "boot" });
      for (const c of s.coefficients) expect([c.stdError, c.statistic, c.pValue]).toEqual([0, Infinity, 0]);
      setSeed(1);
      const flat = rqSummary(rq("y ~ x", { x, y: x.map(() => u) }), { se: "boot" });
      expect(flat.coefficients[1]!.stdError).toBe(0);
      expect(flat.coefficients[1]!.statistic).toBeNaN();
    }
  });
});
