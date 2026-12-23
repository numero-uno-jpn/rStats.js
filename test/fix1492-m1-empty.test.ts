// 1.49.2 (K4): "" of an empty cell in a numeric column of a data frame is a missing value; Number("") is 0
import { describe, expect, it } from "vitest";
import { glmer, lmer, lmerPredict, glmerPredict } from "../src/entries/mixed.js";
import { loess, predictLoess } from "../src/entries/smoothing.js";

const x = [30, 34, 27, 41, 36, 29, 33, 38, 25, 44, 31, 37, 28, 40, 35, 26, 39, 32, 43, 30];
const y = x.map((v, i) => 20 + 0.4 * v + ((i * 7) % 5) + (i % 4));
const s = x.map((_, i) => `s${i % 4}`);
const at = (v: unknown): number[] => x.map((t, i) => (i === 5 ? v : t)) as number[];

describe('"" in a numeric column', () => {
  it("loess leaves the row out", () => {
    const got = loess("y ~ x", { y, x: at("") });
    expect(got.fitted).toEqual(loess("y ~ x", { y, x: at(null) }).fitted);
    expect(got.fitted.length).toBe(19);
  });
  it('predictLoess gives no value for a point ""', () => {
    const f = loess("y ~ x", { y, x });
    expect(predictLoess(f, ["" as unknown as number]).fit).toEqual([NaN]);
  });
  it("the mixed models' predictions are NaN for the row", () => {
    const newdata = { x: [30, "", 35] as number[], s: ["s1", "s2", "s3"] };
    const want = { x: [30, NaN, 35], s: ["s1", "s2", "s3"] };
    const f = lmer("y ~ x + (1|s)", { y, x, s });
    expect(lmerPredict(f, { newdata }).fit).toEqual(lmerPredict(f, { newdata: want }).fit);
    const g = glmer("b ~ x + (1|s)", { b: y.map((v) => Number(v > 34)), x, s }, { family: "binomial" });
    expect(glmerPredict(g, { newdata }).fit).toEqual(glmerPredict(g, { newdata: want }).fit);
  });
});
