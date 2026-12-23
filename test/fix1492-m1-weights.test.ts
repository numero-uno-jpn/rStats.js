// 1.49.2 (K12): one rule for the weights of the survival fits: "", null and NaN leave the row out; 0 is refused, as R's
// coxph refuses it, with a frailty() term too (experiments/fix1492/M1/k12.R)
import { describe, expect, it } from "vitest";
import { coxme } from "../src/entries/mixed.js";
import { coxph, survreg } from "../src/index.js";

const T = [3, 8, 5, 12, 9, 14, 2, 7, 11, 6, 4, 10, 13, 15, 16, 18, 17, 19, 20, 21, 22, 23, 25, 24];
const E = [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0];
const C = T.map((t, i) => ((i * 7) % 11) + t / 10), g = T.map((_, i) => "abcd"[i % 4]!);
const d = { T, E, C, g };
const at = (v: unknown): number[] => T.map((_, i) => (i === 1 ? v : 1)) as number[];

const FITS: [string, (w: number[]) => { n: number }][] = [
  ["coxph", (weights) => coxph("Surv(T, E) ~ C", d, { weights })],
  ["coxph with frailty()", (weights) => coxph("Surv(T, E) ~ C + frailty(g)", d, { weights })],
  ["coxme", (weights) => coxme("Surv(T, E) ~ C + (1|g)", d, { weights })],
  ["survreg", (weights) => survreg("Surv(T, E) ~ C", d, { weights })],
];

describe.each(FITS)("%s", (_, fit) => {
  it.each(["", null, NaN])("leaves out a weight %j", (v) => {
    expect(fit(at(v)).n).toBe(23);
  });
  it("refuses a weight of 0", () => {
    expect(() => fit(at(0))).toThrow("Invalid weights, must be >0");
  });
});
