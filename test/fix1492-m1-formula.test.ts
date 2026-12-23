// 1.49.2 (K10, K11): the formulas of aggregate, manova and the block tests take the names that lm takes; "" in a
// numeric response of aggregate and manova is a missing value
import { describe, expect, it } from "vitest";
import { aggregate } from "../src/entries/descriptive.js";
import { manova, manovaSummary } from "../src/entries/multivariate.js";
import { friedmanTest, pageTest, quadeTest, lm } from "../src/entries/tests.js";

const y = [5, 7, 6, 9, 8, 11, 10, 12, 9, 13, 12, 15], z = [14, 17, 12, 19, 25, 21, 15, 30, 28, 11, 18, 24];
const g = y.map((_, i) => "abc"[Math.floor(i / 4)]!), id = y.map((_, i) => i % 4);
const en = { y, z, g, id }, jp = { "血圧": y, "体重": z, "群": g, "番号": id };
const at = (v: unknown): number[] => y.map((t, i) => (i === 5 ? v : t)) as number[];

describe("Japanese column names", () => {
  it("in lm's formula and in the others", () => {
    expect(lm("血圧 ~ 群", jp).coefficients).toEqual(lm("y ~ g", en).coefficients);
    const n = (v: number[]): number => v.length;
    expect(Object.values(aggregate("血圧 ~ 群", jp, n))).toEqual(Object.values(aggregate("y ~ g", en, n)));
    expect(Object.values(aggregate("cbind(血圧, 体重) ~ 群", jp, n))).toEqual(Object.values(aggregate("cbind(y, z) ~ g", en, n)));
    expect(manovaSummary(manova("cbind(血圧, 体重) ~ 群", jp)).Pillai.values).toEqual(manovaSummary(manova("cbind(y, z) ~ g", en)).Pillai.values);
    expect(manovaSummary(manova("cbind(as.numeric(血圧), 体重 * 2) ~ 群", jp)).Pillai.values).toEqual(manovaSummary(manova("cbind(as.numeric(y), z * 2) ~ g", en)).Pillai.values);
    expect(friedmanTest("血圧 ~ 群 | 番号", jp).pValue).toBe(friedmanTest("y ~ g | id", en).pValue);
    expect(quadeTest("血圧 ~ 群 | 番号", jp).pValue).toBe(quadeTest("y ~ g | id", en).pValue);
    expect(pageTest("血圧 ~ 群 | 番号", jp).pValue).toBe(pageTest("y ~ g | id", en).pValue);
  });
});

describe('"" in a response', () => {
  it.each(["cbind(y, z) ~ g", "cbind(as.numeric(y), z) ~ g", "cbind(y * 2, z) ~ g", "cbind(I(y + z), z) ~ g"])("manova %s", (f) => {
    const run = (v: unknown) => manovaSummary(manova(f, { ...en, y: at(v) })).Pillai.values;
    expect(run("")).toEqual(run(null));
  });
  it("aggregate", () => {
    const n = (v: number[]): number => v.length;
    expect(aggregate("y ~ g", { y: at(""), g }, n)).toEqual(aggregate("y ~ g", { y: at(null), g }, n));
  });
});
