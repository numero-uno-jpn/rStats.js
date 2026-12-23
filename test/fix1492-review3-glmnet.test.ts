// The faults of experiments/review3/coxmeglmnet.md in glmnet (CG4, CG5, CG8, CG10). R's rules:
// experiments/fix1492/J10/02-coxme-glmnet.txt.
import { describe, expect, it } from "vitest";
import { cvGlmnet, glmnet, glmnetPredict } from "../src/models/glmnet.js";

const n = 48;
const u = (i: number, k: number): number => ((i * (k * 14 + 11) + k * 5) % 47) / 23 - 1;
const x = Array.from({ length: n }, (_, i) => [u(i, 1), u(i, 2), u(i, 3), u(i, 4)]);
const y = x.map((r, i) => 1 + 2 * r[0]! + r[1]! + 0.8 * u(i, 7));
const unpenalised = { penaltyFactor: [0, 1, 1, 1] };
const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;

describe("glmnet with an unpenalised column", () => {
  it("CG4: nullDev and devRatio are relative to the model with the intercept alone", () => {
    const fit = glmnet(x, y, { ...unpenalised, lambda: [100] });
    const tss = y.reduce((s, v) => s + (v - mean(y)) ** 2, 0);
    const p = glmnetPredict(fit, x) as number[][];
    const rss = y.reduce((s, v, i) => s + (v - p[0]![i]!) ** 2, 0);
    expect((fit.beta[0] as unknown as number[]).slice(1)).toEqual([0, 0, 0]);
    expect(Math.abs(fit.nullDev / tss - 1)).toBeLessThan(1e-12);
    expect(Math.abs(fit.devRatio[0]! - (1 - rss / tss))).toBeLessThan(1e-12);
    expect(fit.devRatio[0]).toBeGreaterThan(0.3);

    const count = x.map((r, i) => Math.floor(Math.exp(0.8 * r[0]! + 0.3) + (i % 3) / 2));
    const m = mean(count);
    const poisson = glmnet(x, count, { ...unpenalised, family: "poisson", lambda: [100] });
    const nullPoisson = count.reduce((s, v) => s + 2 * (v === 0 ? 0 : v * Math.log(v / m)) - 2 * (v - m), 0);
    expect(Math.abs(poisson.nullDev / nullPoisson - 1)).toBeLessThan(1e-12);

    const event = y.map((v) => (v > 1 ? 1 : 0));
    const q = mean(event);
    const binomial = glmnet(x, event, { ...unpenalised, family: "binomial", lambda: [100] });
    expect(Math.abs(binomial.nullDev / (-2 * n * (q * Math.log(q) + (1 - q) * Math.log(1 - q))) - 1)).toBeLessThan(1e-12);
  });

  it("CG5: the multinomial path starts at the largest lambda without a penalised column", () => {
    const k = y.map((v) => (v < 0 ? "a" : v < 1.6 ? "b" : "c"));
    for (const multinomialType of ["ungrouped", "grouped"] as const) {
      const fit = glmnet(x, k, { ...unpenalised, family: "multinomial", typeMultinomial: multinomialType } as never) as never as { beta: Record<string, number[][]>; lambda: number[]; devRatio: number[] };
      const nonzero = (m: number, j: number): boolean => Object.values(fit.beta).some((b) => Math.abs(b[j]![m]!) > 1e-7);
      expect(nonzero(0, 0)).toBe(true);
      expect([1, 2, 3].some((j) => nonzero(0, j))).toBe(false);
      expect([1, 2, 3].some((j) => nonzero(2, j))).toBe(true);
      expect(fit.devRatio[0]).toBeGreaterThan(0.1);
    }
  });
});

describe("cvGlmnet and predictions", () => {
  it("CG8: a fold whose weights are all 0 does not count: the result without its rows", () => {
    const foldid = x.map((_, i) => (i % 4) + 1);
    const weights = foldid.map((f) => (f === 3 ? 0 : 1));
    const keep = foldid.flatMap((f, i) => (f === 3 ? [] : [i]));
    const lambda = [0.5, 0.2, 0.05, 0.01];
    const take = <T>(v: readonly T[]): T[] => keep.map((i) => v[i]!);
    const k = y.map((v) => (v < 0 ? "a" : v < 1.6 ? "b" : "c"));
    for (const [family, yy] of [["gaussian", y], ["multinomial", k]] as const) {
      const a = cvGlmnet(x, yy as never, { family, foldid, weights, lambda } as never);
      const b = cvGlmnet(take(x), take(yy as never[]) as never, { family, foldid: take(foldid), lambda } as never);
      a.cvm.forEach((v, i) => expect(Math.abs(v / b.cvm[i]! - 1)).toBeLessThan(1e-5));
      a.cvsd.forEach((v, i) => expect(Math.abs(v / b.cvsd[i]! - 1)).toBeLessThan(1e-4));
      expect(a.lambdaMin).toBe(b.lambdaMin);
    }
  });

  it("CG10: a probability of exactly 0.5 is the first class, as the multinomial fit's and R's", () => {
    const tie = x.map((_, i) => i % 2);
    const fit = glmnet(x, tie, { family: "binomial" });
    const s = fit.lambda[0]!;
    expect((glmnetPredict(fit, x.slice(0, 2), { s, type: "response" }) as number[][])[0]).toEqual([0.5, 0.5]);
    expect((glmnetPredict(fit, x.slice(0, 2), { s, type: "class" }) as number[][])[0]).toEqual([0, 0]);
  });
});
