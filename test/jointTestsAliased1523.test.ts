import { describe, expect, it } from "vitest";
import { jointTests } from "../src/models/emmeans.js";
import { lm } from "../src/models/lm.js";

// Two factors with the same groups (each level of h is one of g): up to 1.52.2 the row "(confounded)" was left out, as no
// two rows of the grid differ in g alone. R: experiments/fuzz-judge-1523/joint-aliased-covariate.R (emmeans rounds F to
// three decimals, and takes the row from the rounded ones: D1047).
const each = (levels: string[], n: number): string[] => levels.flatMap((l) => Array<string>(n).fill(l));
const d = {
  y: [4.57, 5.97, 4.98, 5.19, 5.51, 3.46, 6.68, 7.35, 4.92, 3.8, 6.32, 5.06, 7.09, 3.86, 6.25, 5.01, 4.25, 5.66, 3.61, 6.76, 5.61, 7.56, 5.51, 3.3, 5.92, 5.04, 3.67, 5.56, 4.32, 6.21, 5.75, 5.36, 4.63, 5.84, 5.49, 4.27, 5.4, 6.3, 6.61, 6.08, 5.29, 6.14, 4.81, 7.49, 5.82, 6.35, 6.77, 6.94],
  zc: [-0.63, 0.18, -0.84, 1.6, 0.33, -0.82, 0.49, 0.74, 0.58, -0.31, 1.51, 0.39, -0.62, -2.21, 1.12, -0.04, -0.02, 0.94, 0.82, 0.59, 0.92, 0.78, 0.07, -1.99, 0.62, -0.06, -0.16, -1.47, -0.48, 0.42, 1.36, -0.1, 0.39, -0.05, -1.38, -0.41, -0.39, -0.06, 1.1, 0.76, -0.16, -0.25, 0.7, 0.56, -0.69, -0.71, 0.36, 0.77],
  z01: Array.from({ length: 48 }, (_, i) => i % 2), w: Array.from({ length: 48 }, (_, i) => i % 5),
  g: each(["no", "yes"], 24), h: each(["drug", "placebo"], 24),
};
const table = (f: string): (string | number)[][] => {
  const t = jointTests(lm(f, d)).data as Record<string, (string | number)[]>;
  return t["model term"]!.map((m, i) => [m, t.df1![i]!, t.df2![i]!, t["F.ratio"]![i]!]);
};

describe("joint_tests of factors with the same groups (1.52.3)", () => {
  it.each([
    ["y ~ z01 * g + h", [["z01", 1, 44, 0.399], ["h", 1, 44, 1.056], ["(confounded)", 1, 44, 1.547]]],
    ["y ~ zc * g + h", [["zc", 1, 44, 9.456], ["h", 1, 44, 1.889], ["(confounded)", 1, 44, 3.353]]],
    ["y ~ zc + g + h", [["zc", 1, 45, 12.205], ["h", 1, 45, 1.956]]],
    ["y ~ zc * g", [["zc", 1, 44, 9.456], ["g", 1, 44, 1.889], ["zc:g", 1, 44, 0.689]]],
  ] as [string, [string, number, number, number][]][])("%s", (f, r) => {
    const t = table(f);
    expect(t.map((e) => e.slice(0, 3))).toEqual(r.map((e) => e.slice(0, 3)));
    t.forEach((e, i) => expect(Math.abs((e[3] as number) - r[i]![3])).toBeLessThan(0.003));
  });
  it("has no row for a covariate of the offset alone", () => {
    expect(table("y ~ zc + g + offset(w)").map((e) => e[0])).toEqual(["zc", "g"]);
  });
});
