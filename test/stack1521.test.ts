import { describe, expect, it } from "vitest";
import { format } from "../src/format/index.js";
import { fisherTest } from "../src/htest/fisherTest.js";
import { timeROC } from "../src/htest/timeROC.js";
import { parseFormula } from "../src/models/formula.js";
import { lm } from "../src/models/lm.js";
import { lmer } from "../src/models/lmer.js";

// No "Maximum call stack size exceeded" on much data (claude-code-work #55): one argument per row in a call is too many
// from about 125,000 rows, and a function that calls itself once per column or term ends the stack too
const n = 150_000;
let seed = 1;
const unif = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const norm = () => Math.sqrt(-2 * Math.log(unif())) * Math.cos(2 * Math.PI * unif());
const x = Array.from({ length: n }, norm);

describe("150,000 rows", () => {
  it("lmer", { timeout: 60_000 }, () => {
    const effect = Array.from({ length: 50 }, norm);
    const g = x.map((_, i) => `g${i % 50}`);
    const y = x.map((v, i) => 1 + 2 * v + effect[i % 50]! + norm());
    const fit = lmer("y ~ x + (1 | g)", { y, x, g });
    expect(fit.fixef[1]).toBeCloseTo(2, 1);
  });
  it("timeROC with Aalen weights", { timeout: 60_000 }, () => {
    const time = x.map((v) => -Math.log(unif()) * Math.exp(-v / 2));
    const status = x.map(() => (unif() < 0.7 ? 1 : 0));
    const r = timeROC(time, status, x, { cause: 1, times: [0.5], weighting: "aalen", otherMarkers: x.map(() => [norm()]) });
    expect(JSON.stringify(r).length).toBeGreaterThan(0);
  });
});

describe("fisherTest: many columns", () => {
  it("2 x 2,000 is computed", { timeout: 60_000 }, () => {
    const p = fisherTest([Array.from({ length: 2000 }, (_, i) => i % 2), Array.from({ length: 2000 }, (_, i) => 1 - (i % 2))]).pValue;
    expect(p).toBeGreaterThan(0.99);
  });
  it("a table that takes too much work is an error that says so", { timeout: 60_000 }, () => {
    const row = () => Array.from({ length: 1500 }, () => 1);
    expect(() => fisherTest(Array.from({ length: 1500 }, row))).toThrow(/needs more than \d+ steps/);
  });
});

describe("long formulas", () => {
  it("a sum of 10,000 terms is read", () => {
    expect(() => parseFormula(`y ~ ${Array.from({ length: 10_000 }, (_, i) => `x${i}`).join(" + ")}`)).not.toThrow();
  });
  it("a deeply nested one is an error that says so", () => {
    const deep = `${"(".repeat(20_000)}x${")".repeat(20_000)}`;
    expect(() => parseFormula(`y ~ ${deep}`)).toThrow(/within one another/);
    expect(() => lm(`y ~ I(${deep})`, { y: [1, 2, 3, 5], x: [1, 2, 3, 4] })).toThrow(/within one another/);
  });
});

it("format: an object of 150,000 tables", { timeout: 60_000 }, () => {
  const parts = Object.fromEntries(x.map((v, i) => [`k${i}`, { a: v, b: [1, 2, 3] }]));
  expect(() => format(parts)).not.toThrow();
});
