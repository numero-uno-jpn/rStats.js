// 1.49.2 (review r3 F8): data given in another test's form is an error that says the right form, where it was NaN,
// another p-value or an error from deep inside (tTest([a, b]), wilcoxTest(x, g), bartlettTest(x, g)).
import { describe, expect, it } from "vitest";
import { ansariTest, aov, bartlettTest, friedmanTest, jonckheereTest, ksTest, moodTest, pairwiseTTest, quadeTest, tTest, varTest, wilcoxTest, dunnettTest, scheffePostHoc, TukeyHSD, tukeyTest } from "../src/entries/tests.js";

const a = [1, 2, 3, 5, 4];
const b = [2, 4, 7, 9, 6];
const v = [...a, ...b];
const g = [..."aaaaabbbbb"];

describe("a test given data in the wrong form", () => {
  it("bartlettTest takes groups or a formula", () => {
    for (const args of [[v, g], [a, b], [v]]) expect(() => (bartlettTest as (...x: unknown[]) => unknown)(...args)).toThrow(/bartlettTest\(\[a, b/);
    expect(bartlettTest([a, b]).parameter).toBe(1);
  });
  it.each([tTest, wilcoxTest, varTest, ansariTest, moodTest, ksTest])("%o takes two samples", (f) => {
    const test = f as unknown as (...x: unknown[]) => unknown;
    expect(() => test([a, b])).toThrow(/array of numbers/);
    expect(() => test(v, g)).toThrow(/array of numbers/);
  });
  it.each([pairwiseTTest, jonckheereTest])("%o takes values and labels", (f) => {
    expect(() => (f as unknown as (x: unknown) => unknown)([a, b])).toThrow(/'g' is required/);
  });
  it.each([friedmanTest, quadeTest])("%o takes a matrix", (f) => {
    expect(() => (f as unknown as (...x: unknown[]) => unknown)(v, g)).toThrow(/must be a matrix/);
  });
});

// F9: R's usual call, TukeyHSD(aov fit), is not offered: the error says how to call it
describe("a post hoc test given a fitted model", () => {
  const fit = aov("y ~ g", { y: v, g });
  it.each([TukeyHSD, tukeyTest, dunnettTest, scheffePostHoc])("%o", (f) => {
    expect(() => (f as unknown as (x: unknown) => unknown)(fit)).toThrow(/\(x, g\).*fitted model/);
  });
});
