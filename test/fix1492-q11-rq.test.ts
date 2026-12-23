import { describe, expect, it } from "vitest";
import { rq, rqAnova, rqPredictInterval, rqSummary } from "../src/entries/regression.js";

// Review 4, round 3, robustord R3 and R6
const random = (seed: number) => {
  let s = (seed * 7919) % 2147483647;
  const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) u();
  return { u, int: (a: number, b: number) => a + Math.floor(u() * (b - a + 1)), z: () => Math.sqrt(-2 * Math.log(u())) * Math.cos(6.283185307179586 * u()) };
};

describe("rq with the square of a covariate very far from its spread (R3)", () => {
  // x -> origin + unit x is a change of coordinates of 1, x, x^2: the coefficient of x^2 is divided by unit^2, and its
  // standard error, the tests and the intervals of the fit are those at the origin 0
  const r = random(4), X = Array.from({ length: 40 }, () => r.int(0, 20)), y = X.map((v) => 10 + 0.5 * v - 0.03 * v * v + r.z());
  const all = (origin: number, unit: number) => {
    const x = X.map((v) => origin + unit * v), d = { x, y }, fit = rq("y ~ x + I(x^2)", d, { tau: 0.4 }), several = rq("y ~ x + I(x^2)", d, { tau: [0.25, 0.5, 0.75] });
    const own = (se: "nid" | "ker" | "rank") => { const s = rqSummary(fit, { se }); return { c: s.coefficients[2]!, w: s.warnings }; };
    const p = rqPredictInterval(fit, { x: [origin + 10 * unit] }, { interval: "confidence", type: "none" }) as { fit: number[]; lower: number[]; upper: number[] };
    return { nid: own("nid"), ker: own("ker"), rank: own("rank"), width: p.upper[0]! - p.lower[0]!, F: rqAnova(fit, rq("y ~ x", d, { tau: 0.4 })), multi: rqAnova(several) };
  };
  const at0 = all(0, 1);
  // (the squares of 1.7e9 + 60 x are rounded to 512, of the 360 000 of the square of ten minutes)
  it.each([[2e7, 1, 1e-6], [3e7, 1, 1e-6], [5e7, 1, 1e-6], [1.7e12, 3.6e6, 1e-6], [1.7e12, 6e4, 5e-3], [1.7e9, 60, 6e-3]])("x = %d + %d v", (origin, unit, tolerance) => {
    const far = all(origin, unit), close = (a: number, b: number): void => expect(Math.abs(a / b - 1)).toBeLessThan(tolerance);
    close(far.nid.c.stdError * unit ** 2, at0.nid.c.stdError);
    close(far.nid.c.estimate * unit ** 2, at0.nid.c.estimate);
    // (the kernel's residuals carry the rounding of x b, with b of 16 digits)
    expect(Math.abs((far.ker.c.stdError * unit ** 2) / at0.ker.c.stdError - 1)).toBeLessThan(1e-2);
    close(far.width, at0.width);
    close(far.F.statistic, at0.F.statistic);
    // (over the differences of the coefficients of x and x^2, each a double of 16 digits that cancel)
    expect(Math.abs(far.multi.statistic / at0.multi.statistic - 1)).toBeLessThan(10 * tolerance);
    close(far.rank.c.lower! * unit ** 2, at0.rank.c.lower!);
    close(far.rank.c.upper! * unit ** 2, at0.rank.c.upper!);
    expect(far.nid.w).toEqual(at0.nid.w);
  }, 60000);
  it.each([[1e9, 1], [1.7e12, 1000]])("x = %d + %d v: the doubles of x^2 no longer hold it, NaN and a warning", (origin, unit) => {
    const far = all(origin, unit), text = "the columns of the design cannot be told apart in double precision: no standard errors or limits";
    for (const s of [far.nid, far.ker, far.rank]) expect(s.w).toContain(text);
    expect([far.nid.c.stdError, far.ker.c.stdError, far.rank.c.lower, far.width, far.F.statistic, far.multi.statistic].every((v) => Number.isNaN(v))).toBe(true);
    expect(far.F.warnings).toContain(text);
    expect(far.multi.warnings).toContain(text);
  }, 60000);
});

describe("rqSummary, rank limits of tied data (R6)", () => {
  const limits = (d: Record<string, unknown[]>, f: string, tau: number) => rqSummary(rq(f, d as never, { tau }), { se: "rank" }).coefficients;
  const near = (a: number, b: number): boolean => a === b || Math.abs(a - b) <= 1e-6 * (1 + Math.abs(a));
  const samples = Array.from({ length: 80 }, (_, s) => {
    const r = random(s + 5001), n = r.int(7, 40), top = [1, 2, 4, 9][r.int(0, 3)]!;
    const x = Array.from({ length: n }, () => r.int(0, top)), z = x.map(() => r.int(1, 5));
    return { d: { x, z, y: x.map((v, i) => Math.round(3 + v + 0.3 * z[i]! + 2 * r.z())) }, tau: [0.5, 0.25, 0.75, 0.1, 0.37][r.int(0, 4)]! };
  });
  it("x and -x have mirrored limits", () => {
    for (const { d, tau } of samples) {
      const a = limits(d, "y ~ x + z", tau), b = limits({ ...d, x: d.x.map((v) => -v) }, "y ~ x + z", tau);
      expect(near(a[1]!.lower!, -b[1]!.upper!) && near(a[1]!.upper!, -b[1]!.lower!)).toBe(true);
      for (const j of [0, 2]) expect(near(a[j]!.lower!, b[j]!.lower!) && near(a[j]!.upper!, b[j]!.upper!)).toBe(true);
    }
  }, 60000);
  it("y at tau and -y at 1 - tau have mirrored limits, but where quantreg's own rule is not symmetric", () => {
    // (where the dual solution at the start is not the only one, quantreg's path starts from a row with a positive
    // residual, with or without ties: of data with a noise of 1e-6, 12 % are not mirrored either. Before: 39 % here)
    let same = 0, n = 0;
    for (const { d, tau } of samples) {
      const a = limits(d, "y ~ x + z", tau), b = limits({ ...d, y: d.y.map((v) => -v) }, "y ~ x + z", 1 - tau);
      if (!a.every((c, j) => near(c.estimate, -b[j]!.estimate))) continue;
      n++;
      if (a.every((c, j) => near(c.lower!, -b[j]!.upper!) && near(c.upper!, -b[j]!.lower!))) same++;
    }
    expect(n).toBeGreaterThan(60);
    expect(same / n).toBeGreaterThan(0.85);
  }, 60000);
  it("a limit is one that small noises of the data give (the review's data: 2000 noises give -1.3844 or -1.2883)", () => {
    const g = "b,a,c,a,a,c,a,c,a,c,b,c,c,c,c,b,c,a,a,b,c,b,a,a,b,a,b,b".split(","), x = [4, 3, 4, 3, 1, 2, 4, 4, 2, 1, 4, 3, 1, 1, 0, 4, 0, 2, 2, 0, 1, 4, 0, 0, 4, 4, 3, 4];
    const y = [8, 6, 6, 6, 5, 7, 9, 8, 9, 1, 9, 11, 7, 4, 5, 6, 4, 3, 8, 3, 6, 8, 3, 5, 7, 4, 8, 9];
    const lower = limits({ x, g, y }, "y ~ x + g", 0.25)[3]!.lower!;
    expect(Math.min(Math.abs(lower + 1.3844), Math.abs(lower + 1.2883))).toBeLessThan(1e-4);
  });
});
