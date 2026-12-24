import { expect, it } from "vitest";
import { mediationMonteCarlo, sobelTest } from "../src/causal/mediationProcedures.js";
import { wilcoxTest } from "../src/htest/wilcoxTest.js";
import { emmeans } from "../src/models/emmeans.js";
import { emmSummary } from "../src/models/emmeans.js";
import { lm } from "../src/models/lm.js";
import { multinom, multinomSummary } from "../src/models/multinom.js";

const random = (seed: number) => { let s = seed; return () => (s = (s * 48271) % 2147483647) / 2147483647; };

it("wilcoxTest: the exact interval with ties or zeros is the inverse of the test, and mirrors", () => {
  const u = random(11), int = (a: number, b: number): number => a + Math.floor((b - a + 1) * u());
  for (let r = 0; r < 300; r++) {
    const two = r % 2 === 0, level = [0.8, 0.9, 0.95][int(0, 2)]!, o = { exact: true, confInt: true, confLevel: level };
    const x = Array.from({ length: int(4, 10) }, () => int(-2, 8)), y = Array.from({ length: int(4, 10) }, () => int(0, 8));
    const [low, high] = (two ? wilcoxTest(x, y, o) : wilcoxTest(x, o)).confInt!;
    for (let mu = -12; mu <= 12; mu += 0.25) {
      if (mu < low! || mu > high!) expect((two ? wilcoxTest(x, y, { exact: true, mu }) : wilcoxTest(x, { exact: true, mu })).pValue).toBeLessThanOrEqual(1 - level + 1e-9);
    }
    const [a, b] = (two ? wilcoxTest(y, x, o) : wilcoxTest(x.map((v) => -v), o)).confInt!;
    expect([-b! + 0, -a! + 0]).toEqual([low! + 0, high! + 0]);
  }
});
it("wilcoxTest: the interval of D0079's example is that of R 4.6.2, at the level of the tails outside it", () => {
  const w = wilcoxTest([1, 2, 2, 4], [2, 3, 5, 5], { exact: true, confInt: true });
  expect(w.confInt).toEqual([-4, 2]);
  expect(w.confLevel).toBeCloseTo(0.971428571, 8);
});
it("multinomSummary: a table of counts has the pseudo R2 of the same data row by row", () => {
  const z = ["l", "m", "h", "m", "l", "h", "m", "l", "h", "m", "h", "l"], x = [1, 3, 5, 2, 3, 4, 1, 2, 5, 3, 2, 1], w = [2, 1, 3, 1, 2, 1, 1, 1, 1, 1, 2, 1];
  const rows = <T>(v: T[]): T[] => v.flatMap((q, i) => Array<T>(w[i]!).fill(q));
  const a = multinomSummary(multinom("z ~ x", { z, x }, { weights: w })), b = multinomSummary(multinom("z ~ x", { z: rows(z), x: rows(x) }));
  expect(a.coxSnell).toBeCloseTo(b.coxSnell, 9);
  expect(a.nagelkerke).toBeCloseTo(b.nagelkerke, 9);
});
it("sobelTest and mediationMonteCarlo: a curved term of the mediator is an error that names mediate", () => {
  const X = Array.from({ length: 20 }, (_, i) => i / 2), M = X.map((v, i) => v + Math.sin(i * 3)), Y = M.map((v, i) => v * v + Math.cos(i * 5));
  const m = lm("M ~ X", { X, M }), y = lm("Y ~ X + M + I(M^2)", { X, M, Y }), o = { treat: "X", mediator: "M" };
  expect(() => sobelTest(m, y, o)).toThrow(/I\(M\^2\).*use mediate/);
  expect(() => mediationMonteCarlo(m, y, o)).toThrow(/I\(M\^2\).*use mediate/);
});
it("emmeans: a row of weight 0 is not in the covariates' means", () => {
  const h = ["u", "v", "u", "v", "u", "v", "v", "u", "v", "v"], z = [1, 3, 2, 5, 4, 6, 8, 3, 5, 9], q = [1, 2, 3, 4, 5, 6, 7, 8, 9, 1000];
  const all = emmSummary(emmeans(lm("z ~ h + q", { z, h, q }, { weights: [1, 1, 1, 1, 1, 1, 1, 1, 1, 0] }), "h"));
  const without = emmSummary(emmeans(lm("z ~ h + q", { z: z.slice(0, 9), h: h.slice(0, 9), q: q.slice(0, 9) }), "h"));
  expect(all.data.emmean).toEqual((without.data.emmean as number[]).map((v) => expect.closeTo(v, 10)));
});
