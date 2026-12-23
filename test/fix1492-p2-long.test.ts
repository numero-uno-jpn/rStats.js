// review4 L1: an array as long as the data is not spread into the arguments of a call (a call takes about 1e5)
import { describe, expect, it } from "vitest";
import * as index from "../src/index.js";
import { fittedDensity } from "../src/htest/fitDensity.js";
import * as regression from "../src/entries/regression.js";
import * as htests from "../src/entries/tests.js";

const R = { ...index, ...htests, ...regression };
const n = 200000;
const x = Array.from({ length: n }, (_, i) => Math.sin(i * 1.7) * 2);
const z = Array.from({ length: n }, (_, i) => Math.cos(i * 0.9));
const d = { x, z, y: x.map((v, i) => v + Math.sin(i * 0.31)) };

describe("200000 rows", () => {
  it("drop1 of a fit without an intercept", () => {
    const got = R.drop1(R.lm("y ~ x + z - 1", d), d).deviance;
    // the refits of the formula
    const rss = (f: string): number => R.lm(f, d).residuals.reduce((a, r) => a + r * r, 0);
    expect(got[1]! / rss("y ~ z - 1")).toBeCloseTo(1, 10);
    expect(got[2]! / rss("y ~ x - 1")).toBeCloseTo(1, 10);
  }, 120000);
  it("fittedDensity (Weibull)", () => {
    const density = fittedDensity("weibull", x.map((v) => Math.abs(v) + 0.1));
    expect(density([0.5, 1]).every(Number.isFinite)).toBe(true);
  }, 120000);
  it("survfit of a Cox model", () => {
    const sd = { time: x.map((_, i) => i + 1), x, s: x.map(() => 1) };
    const s = R.survfit(R.coxph("Surv(time, s) ~ x", sd)) as unknown as { time: number[] };
    expect(s.time.length).toBe(n);
  }, 300000);
});
