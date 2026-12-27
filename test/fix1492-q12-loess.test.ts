// 1.49.2, block Q12 (experiments/review4/round5/loessarima.md, L1 to L3): the interpolant and the local fit. (Since
// block Q16 one of the two is the surface of the whole fit.) Every fitted and predicted value over the kinds of data of all the reviews
// (test/helpers/loessKinds.ts) against the exact local least squares fit, computed there by orthogonal columns; the
// fixture (experiments/fix1492/Q12/fixture.mjs) lists the values where 1.49.1 was off by more than 1 % of the range of y
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type LoessOptions, anovaLoess, loess, loessSmooth, predictLoess } from "../src/smoothing/loess.js";
import { type Case, exactLocal, kinds, randomCase } from "./helpers/loessKinds.js";

const known = JSON.parse(readFileSync(new URL("./fixtures/fix1492-q12-loess.json", import.meta.url), "utf8")) as Record<string, { seed: number; off: number[]; first?: number[] }[]>;

const valuesOf = ({ x, y, options, at }: Case): number[] => {
  const fit = loess(x, y, { ...options, statistics: "none" });
  return [...fit.fitted, ...predictLoess(fit, at).fit];
};

describe("loess: every kind of data against the exact local fit", () => {
  it("the table has every kind", () => expect(Object.keys(known)).toEqual(Object.keys(kinds)));
  for (const [kind, list] of Object.entries(known)) {
    it(kind, () => {
      for (const { seed, off, first } of list) {
        const c = randomCase(kinds[kind]!, seed)!, values = valuesOf(c), range = Math.max(...c.y) - Math.min(...c.y);
        const exact = [...c.x, ...c.at].map((x0) => exactLocal(c, x0));
        // here R's own interpolant is up to 4 % of the range off the local fits (its cells since 1.50.0): R's values
        const isAsR = kind === "ties" && seed === 3;
        if (isAsR) [2, 2.3, 3.5].forEach((x0, k) => expect(values[[...c.x, ...c.at].findIndex((v) => Number(v) === x0)]).toBeCloseTo([38.48981, 38.41836, 35.88571][k]!, 4));
        const wrong = exact.flatMap((e, i) => {
          if (!(e.growth <= 100)) return [];
          // right wherever 1.49.1 was, and at no observation far off (between them R's interpolant can be, across a gap)
          const between = i >= c.y.length, limit = !off.includes(i) ? (between ? 0.02 : 0.01) : e.growth <= 5 && !between ? 0.6 : Infinity;
          return Math.abs(values[i]! - e.value) <= limit * range ? [] : [{ case: c.name, x0: [...c.x, ...c.at][i], got: values[i], exact: e.value }];
        });
        if (!isAsR) expect(wrong).toEqual([]);
        // the value of 1.49.1, or one nearer to the local fit
        first?.forEach((v, i) => {
          if (exact[i]!.growth <= 100 && Math.abs(values[i]! - v) > 1e-9 * range) expect(Math.abs(values[i]! - exact[i]!.value)).toBeLessThan(Math.abs(v - exact[i]!.value) + 1e-9 * range);
        });
        // a constant is itself
        valuesOf({ ...c, y: c.y.map(() => 100) }).forEach((v, i) => { if (exact[i]!.growth <= 100) expect(v).toBeCloseTo(100, 7); });
      }
    });
  }
});

describe("loess: a vertex whose slope comes from near-ties (L1)", () => {
  const x = [1, 1.00001, 1.99999, 2, 2, 2, 2, 3, 3.00001, 3.00001, 3.00001, 3.00001, 3.99999, 3.99999, 4, 4, 4, 4, 4, 4, 4.00001, 5, 5, 7, 7, 7];
  const y = [33.8, 32.5, 35.1, 34.4, 33.5, 35.2, 32, 35.8, 33.2, 36.1, 36.2, 36.4, 32.4, 33.4, 34, 34.6, 34.8, 33.8, 34.4, 34.6, 35.1, 33, 33.2, 28.5, 26.3, 27.7];
  const rounded = x.map((v) => Math.round(v));
  it("the values at the observations are the local fits there", () => {
    const fit = loess(x, y), plain = loess(rounded, y);
    expect(fit.fitted[25]).toBeCloseTo((28.5 + 26.3 + 27.7) / 3, 6); // the mean at the last dose
    fit.fitted.forEach((v, i) => expect(v).toBeCloseTo(exactLocal({ x, y, options: { span: 0.75, degree: 2, surface: "direct", normalize: true } }, x[i]!).value, 3));
    // (the two values 1e-5 apart at the dose 3 have fits of their own: one more parameter)
    expect(Math.abs(fit.enp - plain.enp)).toBeLessThan(1);
    expect(Math.abs(fit.s - plain.s)).toBeLessThan(0.05);
    const [p, q] = [fit, plain].map((f) => predictLoess(f, [7], { se: true }));
    expect(p!.se![0]).toBeCloseTo(q!.se![0]!, 1);
    expect(Math.abs(p!.df! - q!.df!)).toBeLessThan(1);
    expect(anovaLoess(fit, loess(x, y, { degree: 1 })).pValue[1]).toBeCloseTo(anovaLoess(plain, loess(rounded, y, { degree: 1 })).pValue[1]!, 1);
    expect(loessSmooth(x, y, { degree: 2, span: 0.75, family: "gaussian" }).y[49]).toBeCloseTo(27.5, 6);
    expect(loess(x, y, { family: "symmetric" }).fitted[25]).toBeCloseTo(loess(rounded, y, { family: "symmetric" }).fitted[25]!, 1);
  });
  it("jitter in the third decimal", () => {
    const x3 = [0.998, 0.999, 1.999, 3, 3.001, 3.998, 3.999, 4, 4, 4.002, 4.002, 4.002, 5.001, 7, 7.002, 7.004, 9.996, 9.999, 10];
    const y3 = [32.1, 31.8, 33.7, 34.5, 36.1, 34.3, 34.1, 33.3, 34, 35.7, 35.1, 34.6, 33.1, 30.5, 29.1, 28, 24.7, 24.7, 24.7];
    const fit = loess(x3, y3, { span: 0.6 });
    expect(fit.fitted[12]).toBeCloseTo(33.1, 1);
    expect(fit.enp).toBeLessThan(8);
  });
  it("trace, deltas and standard errors are those of the operator of the values", () => {
    for (const options of [{}, { span: 0.5, degree: 1 }, { span: 0.4 }] as LoessOptions[]) {
      const at = [1.5, 4.000001, 5.01, 6], fit = loess(x, y, options), p = predictLoess(fit, at, { se: true });
      const columns = x.map((_, j) => { const f = loess(x, x.map((_, i) => (i === j ? 1 : 0)), { ...options, statistics: "none" }); return { L: f.fitted, l: predictLoess(f, at).fit }; });
      const M = x.map((_, i) => x.map((_, j) => x.reduce((s, _, k) => s + ((k === i ? 1 : 0) - columns[i]!.L[k]!) * ((k === j ? 1 : 0) - columns[j]!.L[k]!), 0)));
      expect(fit.traceHat).toBeCloseTo(columns.reduce((s, c, j) => s + c.L[j]!, 0), 8);
      expect(fit.oneDelta).toBeCloseTo(M.reduce((s, r, i) => s + r[i]!, 0), 8);
      expect(fit.twoDelta).toBeCloseTo(M.reduce((s, r) => r.reduce((t, v) => t + v * v, s), 0), 8);
      fit.fitted.forEach((v, i) => expect(v).toBeCloseTo(columns.reduce((s, c, j) => s + c.L[i]! * y[j]!, 0), 8));
      at.forEach((_, a) => expect(p.se![a]! / fit.s).toBeCloseTo(Math.hypot(...columns.map((c) => c.l[a]!)), 8));
      expect(predictLoess(fit, x).fit).toEqual(fit.fitted);
    }
  });
});

describe("loess: a point at the bandwidth up to the rounding of x (L2)", () => {
  const whole = [0, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 4, 5, 5], y = [100, 102, 99, 103, 101, 103, 102, 102, 103, 102, 104, 106, 106, 104];
  for (const degree of [1, 2] as const) for (const [from, step] of [[2000, 0.1], [1000, 0.1], [500, 0.02], [300, 0.01], [-45000, 0.1], [0, 1e-9], [0, 1e9]] as const) {
    it(`from ${from} by ${step}, degree ${degree}`, () => {
      for (const surface of ["interpolate", "direct"] as const) for (const span of [0.3, 0.5, 0.75]) {
        // (2000.1 as it is typed)
        const x = whole.map((v) => (from === 0 ? v * step : +(from + v * step).toFixed(2))), o = { degree, surface, span, statistics: "none" as const };
        const plain = loess(whole, y, o).fitted, ones = loess(x, y.map(() => 100), o).fitted;
        ones.forEach((v) => expect(v).toBeCloseTo(100, 8));
        loess(x, y, o).fitted.forEach((v, i) => expect(v).toBeCloseTo(plain[i]!, 5));
      }
    });
  }
  it("loessSmooth of a constant", () => {
    loessSmooth(whole.map((v) => +(2000 + v / 10).toFixed(1)), y.map(() => 100)).y.forEach((v) => expect(v).toBeCloseTo(100, 8));
  });
  it("two predictors", () => {
    const rows = Array.from({ length: 40 }, (_, i) => [i % 7, (i * i) % 5]), z = rows.map(([a, b], i) => 5 * a! + b! + (i % 4));
    const plain = loess(rows, z, { degree: 1, span: 0.5, normalize: false }).fitted;
    loess(rows.map(([a, b]) => [2000 + a! / 10, b! / 10 - 300]), z, { degree: 1, span: 0.5, normalize: false }).fitted.forEach((v, i) => expect(v).toBeCloseTo(plain[i]!, 7));
  });
});

describe("loess: a predictor constant after trimming (L3)", () => {
  it("0/1 and 1/2 give the same fit", () => {
    for (const ones of [1, 2, 3]) {
      const rows = (from: number): number[][] => Array.from({ length: 30 }, (_, i) => [((i * 7) % 30) + (i % 3) / 10, from + (i < ones ? 1 : 0)]);
      const y = rows(0).map(([a, b], i) => 40 + a! / 3 + 2 * b! + ((i * i) % 5)), plain = loess(rows(1), y, { degree: 1 }).fitted;
      for (const from of [0, 5, -7, 0.1]) loess(rows(from), y, { degree: 1 }).fitted.forEach((v, i) => expect(v).toBeCloseTo(plain[i]!, 9));
    }
  });
});

describe("loess: between doses whose neighbours do not determine the fit", () => {
  it("keeps the interpolant of 1.49.1 and of R (case loess#24 of the comparison with R)", () => {
    const x = [3,5,2,4,4,3,2,4,3,4,2,3,2,5,4,2,3,2,2,2,4,4,4,3,3,2,3,3,3,3,2,4,2,4,1,3,2,1,3,3,3,3,2,2,2,4,2,3,4,4,3,4,2,4,1,4,2,4,3,1,2,4,4,3,2,4,4];
    const y = [4,4,2,5,5,4,2,5,5,6,3,3,2,4,5,4,4,2,2,3,5,5,6,4,5,3,4,4,4,4,3,5,2,5,4,3,2,3,3,5,4,4,2,3,2,5,2,5,5,6,3,5,2,4,3,6,4,5,3,4,3,4,5,4,4,6,5]; // (in units of 1e-4)
    const p = predictLoess(loess(x, y), [3.5, 2.5]).fit; // R 4.6.2: 0.0004543304 and 0.0003303125
    expect(p[0]).toBeCloseTo(4.543304, 6);
    expect(p[1]).toBeCloseTo(3.303125, 6);
  });
});

describe("loess: ties at the bandwidth of every neighbour", () => {
  it("a group of ties at the end as large as the span has its mean, up to the interpolation", () => {
    const x = [1, 2, 3, 4, 5, 6, 7, 7, 7, 7, 7, 7], y = [1, 2, 3, 4, 5, 6, 8, 9, 8, 9, 8, 9];
    for (const degree of [0, 1, 2] as const) loess(x, y, { span: 0.5, degree }).fitted.slice(6).forEach((v) => expect(v).toBeCloseTo(8.5, 1));
  });
});
