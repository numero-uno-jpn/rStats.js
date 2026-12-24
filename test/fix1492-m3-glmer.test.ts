// 1.49.2, block M3, K15: glmer with a fixed covariate far from 0 (a Julian day) ended in "did not converge", and at
// x + 1e5 gave standard errors 20 % off. Oracle: the fit of x itself (the origin moves the intercept only).
import { describe, expect, it } from "vitest";
import { glmer, glmerPredict } from "../src/entries/mixed.js";

let u = 5;
const R = (): number => (u = (u * 16807) % 2147483647) / 2147483647;
const N = (): number => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const x = Array.from({ length: 60 }, () => Math.round((30 + 8 * N()) * 10) / 10);
const G = x.map((_, i) => "123"[i % 3]!), s = x.map((_, i) => `s${Math.floor(i / 6)}`), e: Record<string, number> = {};
const y = x.map((v, i) => Math.round((20 + 0.4 * v + 2 * Number(G[i] === "2") + 3 * N() + 4 * (e[s[i]!] ??= N())) * 10) / 10);
const responses = {
  binomial: y.map((v) => (v > 34 ? 1 : 0)),
  poisson: y.map((v) => Math.max(0, Math.round((v - 25) / 3))),
  Gamma: y,
};
const fitAt = (family: keyof typeof responses, k: number, nAGQ = 1) =>
  glmer("r ~ X + G + (1|s)", { r: responses[family], X: x.map((v) => v + k), G, s }, { family, nAGQ, ...(family === "Gamma" ? { link: "log" } : {}) });

describe("glmer does not depend on the origin of a fixed covariate", () => {
  for (const [family, nAGQ] of [["binomial", 1], ["poisson", 1], ["Gamma", 1], ["binomial", 0], ["binomial", 7]] as const) {
    it(`${family}, nAGQ ${nAGQ}`, () => {
      const at = fitAt(family, 0, nAGQ);
      for (const k of [1e5, 1e6, 2.46e6]) {
        const f = fitAt(family, k, nAGQ);
        expect(f.logLik / at.logLik).toBeCloseTo(1, 8);
        expect(f.theta[0]! / at.theta[0]!).toBeCloseTo(1, 6);
        expect(f.fixef[1]! / at.fixef[1]!).toBeCloseTo(1, 6);
        expect(Math.sqrt(f.vcov[1]![1]! / at.vcov[1]![1]!)).toBeCloseTo(1, 6);
        const newdata = (o: number) => ({ X: [30 + o, 20 + o], G: ["1", "2"], s: ["s1", "s2"] });
        const p = glmerPredict(f, { newdata: newdata(k) }).fit, q = glmerPredict(at, { newdata: newdata(0) }).fit;
        p.forEach((v, i) => expect(v).toBeCloseTo(q[i]!, 6));
      }
    });
  }
});
