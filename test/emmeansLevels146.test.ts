// 1.46.0: emmeans of a fit whose numeric column the `levels` option made a factor. The reference grid had taken the
// column as a covariate (its mean 5.33) and then stopped on "factor dose has new level 5.33333333333333"; R's emmeans of
// the same fit (the column made a factor with those levels before the fit) gives the levels in their order. R values
// from experiments/levels146/05-emmeans-levels.R (R 4.6.2, emmeans in the oracle image).
import { describe, expect, it } from "vitest";
import { glm, lm } from "../src/index.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";

function close(actual: ArrayLike<number | string>, expected: readonly number[], tolerance: number): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    const a = Number(actual[i]);
    const e = expected[i]!;
    expect(Math.abs(a - e), `[${i}] ${a} vs ${e}`).toBeLessThanOrEqual(tolerance * Math.max(1, Math.abs(e)));
  }
}

const i = Array.from({ length: 24 }, (_, k) => k);
const dose = i.map((k) => [1, 5, 10][k % 3]!);
const x = i.map((k) => Math.sin(k * 1.7) * 2 + k / 6);
const y = x.map((v, k) => v + (dose[k] === 10 ? 1 : 0) + Math.cos(k * 3.1));
const yb = y.map((v, k) => (v + Math.sin(k * 7) > 2 ? 1 : 0));
const data = { y, yb, x, dose };

describe("emmeans of a numeric column made a factor by levels (R's factor(dose, levels = c(10, 1, 5)))", () => {
  it("lm: the levels in their order, the means and standard errors as R", () => {
    const s = emmSummary(emmeans(lm("y ~ x + dose", data, { levels: { dose: [10, 1, 5] } }), "dose"));
    expect(s.data.dose!.map(String)).toEqual(["10", "1", "5"]);
    close(s.data.emmean!, [3.0352511965678746, 1.9867139705204271, 1.9700217769665667], 1e-12);
    close(s.data.SE!, [0.33504099220819722, 0.33887522606774112, 0.33309233856331449], 1e-12);
    close(s.data.df!, [20, 20, 20], 0);
  });
  it("glm (binomial, the link scale) as R", () => {
    const s = emmSummary(emmeans(glm("yb ~ x + dose", data, { family: "binomial", levels: { dose: [10, 1, 5] } }), "dose"));
    expect(s.data.dose!.map(String)).toEqual(["10", "1", "5"]);
    close(s.data.emmean!, [1.43474697487860503, -1.12984175549701193, -0.21748536471598146], 1e-9);
    close(s.data.SE!, [1.0398503614574970, 1.0095730166773269, 0.9075567049457044], 1e-9);
  });
  it("the levels as texts give the same summary; without levels the column stays a covariate", () => {
    const a = emmSummary(emmeans(lm("y ~ x + dose", data, { levels: { dose: [10, 1, 5] } }), "dose"));
    const b = emmSummary(emmeans(lm("y ~ x + dose", data, { levels: { dose: ["10", "1", "5"] } }), "dose"));
    expect(a.data).toEqual(b.data);
    const c = emmSummary(emmeans(lm("y ~ x + dose", data), "dose"));
    expect(c.data.dose!.length).toBe(1);
  });
});
