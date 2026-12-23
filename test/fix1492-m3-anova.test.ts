// 1.49.2, block M3, K7: the sequential (type I) table of an lmer fit is that of the rows in the fit. A row left out for a
// missing weight or offset still entered the cross product of the hypotheses. Oracle: the fit of the data without the row.
import { describe, expect, it } from "vitest";
import { lmer, lmerAnova } from "../src/entries/mixed.js";

let u = 5;
const R = (): number => (u = (u * 16807) % 2147483647) / 2147483647;
const N = (): number => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const X = Array.from({ length: 60 }, () => Math.round((30 + 8 * N()) * 10) / 10);
const G = X.map((_, i) => "123"[i % 3]!), s = X.map((_, i) => `s${Math.floor(i / 6)}`), e: Record<string, number> = {};
const y = X.map((v, i) => Math.round((20 + 0.4 * v + 2 * Number(G[i] === "2") + 3 * N() + 4 * (e[s[i]!] ??= N())) * 10) / 10);
const w = X.map(() => 1 + Math.floor(R() * 4));
const drop = <T>(v: readonly T[]): T[] => v.filter((_, i) => i !== 3);
const put = (v: readonly number[], t: number | null): (number | null)[] => v.map((a, i) => (i === 3 ? t : a));
const data = { y, X, G, s };
const without = { y: drop(y), X: drop(X), G: drop(G), s: drop(s) };
const formula = "y ~ X + G + (1|s)";

describe("lmerAnova type I counts the rows of the fit only", () => {
  for (const ddf of ["Satterthwaite", "Kenward-Roger"] as const) {
    const table = (fit: ReturnType<typeof lmer>): number[] => {
      const t = lmerAnova(fit, { type: 1, ddf });
      return [...t.sumSq, ...t.F, ...t.denDF];
    };
    const close = (a: number[], b: number[]): void => a.forEach((v, i) => expect(v / b[i]!).toBeCloseTo(1, 8));
    for (const [name, missing] of [["NaN", NaN], ["null", null]] as const) {
      it(`${ddf}: a weight that is ${name}`, () => {
        close(table(lmer(formula, data, { weights: put(w, missing) })), table(lmer(formula, without, { weights: drop(w) })));
      });
    }
    it(`${ddf}: an offset that is NaN, without weights`, () => {
      close(table(lmer(formula, data, { offset: put(y.map(() => 0), NaN) as number[] })), table(lmer(formula, without)));
    });
  }
});
