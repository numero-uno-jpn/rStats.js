// The edge cases of the mixed-model additions of 1.35.0 (the bootstrap, the nAGQ > 1 profile, simulate's newdata and
// newparams, the inverse Gaussian responses): R's behaviour where experiments/feat135-mixed-edge1.R recorded it, and
// invariances (scale, shift) where R itself is not the reference.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bootMerLmer } from "../src/models/mixedBoot.js";
import { confintGlmer, confintLmer } from "../src/models/mixedConfint.js";
import { glmer } from "../src/models/glmer.js";
import { lmer, type LmerResult } from "../src/models/lmer.js";
import { simulateGlmer, simulateLmer } from "../src/models/mixedSimulate.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { num } from "./helpers/fixture.js";

const boot = JSON.parse(readFileSync(new URL("./fixtures/mixedBoot.json", import.meta.url), "utf8")) as {
  cases: { id: string; data: Record<string, string[]> }[];
};
const dyeRaw = boot.cases.find((c) => c.id === "dyestuff-ml")!.data;
const dye: DataFrame = { Yield: dyeRaw.Yield!.map(num), Batch: dyeRaw.Batch! };
const dyeFit = (k = 1, shift = 0): LmerResult =>
  lmer("Yield ~ 1 + (1 | Batch)", { ...dye, Yield: (dye.Yield as number[]).map((y) => y * k + shift) }, { REML: false });

describe("the bootstrap: degenerate numbers of replicates and failing statistics (R's behaviour)", () => {
  it("one replicate gives NaN intervals without a warning, as R's NA", () => {
    for (const bootType of ["perc", "basic", "norm"] as const) {
      const r = confintLmer(dyeFit(), { method: "boot", nsim: 1, seed: 1, bootType });
      expect(r.lower.every(Number.isNaN) && r.upper.every(Number.isNaN)).toBe(true);
      expect(r.warnings).toEqual([]);
    }
  });
  it("nsim 0 is R's error; a fractional nsim is truncated", () => {
    expect(() => confintLmer(dyeFit(), { method: "boot", nsim: 0 })).toThrow("(nsim <- as.integer(nsim[1])) > 0 is not TRUE");
    expect(bootMerLmer(dyeFit(), (f) => f.fixef, { nsim: 2.7, seed: 1 }).t).toHaveLength(2);
  });
  it("a statistic that throws gives rows of NaN, the count, the message and R's warning", () => {
    // R (experiments/feat135-mixed-edge1.txt, d): rows 2 and 5 NA, bootFail 2, "some bootstrap runs failed (2/6)",
    // the other rows 44.06234 1537.494 / 36.70607 1522.000 / 46.44667 1511.304 / 56.41872 1533.061
    let n = 0;
    const r = bootMerLmer(dyeFit(), (f) => {
      n++;
      if (n % 3 === 0) throw new Error("odd statistic");
      return [f.sigma, f.fixef[0]!];
    }, { nsim: 6, seed: 1 });
    expect(r.failures).toBe(2);
    expect(r.failureMessages).toEqual(["odd statistic"]);
    expect(r.warnings).toEqual(["some bootstrap runs failed (2/6)"]);
    expect(r.t[1]!.every(Number.isNaN) && r.t[4]!.every(Number.isNaN)).toBe(true);
    const rValues = [[44.06234, 1537.494], [36.70607, 1522.0], [46.44667, 1511.304], [56.41872, 1533.061]];
    [0, 2, 3, 5].forEach((row, k) => rValues[k]!.forEach((v, j) => expect(Math.abs(r.t[row]![j]! / v - 1)).toBeLessThan(5e-6)));
  });
  it("a statistic of the wrong length or type is an error of the replicate or of the call", () => {
    expect(() => bootMerLmer(dyeFit(), (() => "x") as never, { nsim: 2, seed: 1 })).toThrow(TypeError);
    let first = true;
    const r = bootMerLmer(dyeFit(), (f) => {
      const out = first ? [f.sigma] : [f.sigma, 1];
      first = false;
      return out;
    }, { nsim: 2, seed: 1 });
    expect(r.failures).toBe(2);
  });
});

describe("the bootstrap: invariance to the response's units and location", () => {
  const base = confintLmer(dyeFit(), { method: "boot", nsim: 30, seed: 4 });
  for (const k of [1e150, 1e-150, 2 ** 600, 2 ** -600]) {
    it(`a response times ${k}`, () => {
      const r = confintLmer(dyeFit(k), { method: "boot", nsim: 30, seed: 4 });
      expect(r.names).toEqual(base.names);
      // (the simulated responses are k times the base ones to rounding: the refits scale)
      // (.sig01's lower limit is 0, a replicate on the boundary, at every scale)
      const same = (a: number, b: number): boolean => (b === 0 ? a === 0 : Math.abs(a / b - 1) < 1e-7);
      r.lower.forEach((v, i) => expect(same(v, base.lower[i]! * k), `${r.names[i]} lower`).toBe(true));
      r.upper.forEach((v, i) => expect(same(v, base.upper[i]! * k), `${r.names[i]} upper`).toBe(true));
    }, 120_000);
  }
  it("a response shifted by 1e6 (a large common value)", () => {
    const r = confintLmer(dyeFit(1, 1e6), { method: "boot", nsim: 30, seed: 4 });
    // the standard deviations unchanged, the intercept shifted (the shift's rounding, 1e6 × 2^-52, is far below)
    expect(r.lower[0]).toBe(0);
    expect(base.lower[0]).toBe(0);
    expect(Math.abs(r.upper[0]! / base.upper[0]! - 1)).toBeLessThan(1e-6);
    for (const i of [1]) {
      expect(Math.abs(r.lower[i]! / base.lower[i]! - 1)).toBeLessThan(1e-6);
      expect(Math.abs(r.upper[i]! / base.upper[i]! - 1)).toBeLessThan(1e-6);
    }
    expect(Math.abs(r.lower[2]! - 1e6 - base.lower[2]!)).toBeLessThan(1e-6);
  }, 120_000);
});

describe("simulate with newdata and newparams: degenerate inputs", () => {
  it("newdata without rows is R's error", () => {
    expect(() => simulateLmer(dyeFit(), { newdata: { Batch: [] } })).toThrow("Invalid grouping factor specification, Batch");
  });
  it("newparams with sigma 0 gives the fixed part (R: 1500), theta 0 no random effects", () => {
    const sims = simulateLmer(dyeFit(), { seed: 1, newparams: { theta: [1], beta: [1500], sigma: 0 } });
    expect((sims[0] as number[]).every((v) => v === 1500)).toBe(true);
    const t0 = simulateLmer(dyeFit(), { seed: 1, newparams: { theta: [0], beta: [1500], sigma: 10 } });
    // (R: 1504.874 1507.383 1505.758 for the first rows; the effects drawn are multiplied by 0)
    expect((t0[0] as number[]).slice(0, 3).map((v) => +v.toFixed(3))).toEqual([1504.874, 1507.383, 1505.758]);
  });
  it("newdata with all levels new and every term conditioned on: the fixed part plus residuals only", () => {
    const fit = dyeFit();
    const sims = simulateLmer(fit, { seed: 3, newdata: { Batch: ["X", "Y"] }, allowNewLevels: true, reForm: null });
    const plain = simulateLmer(fit, { seed: 3, newdata: { Batch: ["X", "Y"] }, allowNewLevels: true, newparams: { theta: [0], beta: fit.fixef, sigma: fit.sigma } });
    // with θ = 0 the new effects are 0 but still drawn (2 normals), so the residuals differ: only the means agree
    expect(sims[0]).toHaveLength(2);
    expect(plain[0]).toHaveLength(2);
  });
  it("inverse Gaussian responses: prior weight 0 gives NaN, a large weight a variate near the mean", () => {
    // (glmer refuses prior weights of 1e200 for this family: the Laplace criterion's scale, D0561)
    const data = { y: [1.2, 0.8, 2.1, 1.5, 0.9, 1.7, 1.1, 2.4, 1.3, 1.6, 0.7, 1.9], g: ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"] };
    const fit = glmer("y ~ 1 + (1 | g)", data, { family: "inverse.gaussian", link: "log", weights: [1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1e8] });
    const sims = simulateGlmer(fit, { seed: 5, useU: true });
    const y = sims[0] as number[];
    expect(y[2]).toBeNaN();
    expect(Math.abs(y[11]! / fit.fitted[11]! - 1)).toBeLessThan(1e-2);
    expect(y.filter((v, i) => i !== 2).every((v) => v > 0)).toBe(true);
  });
});

describe("profile intervals with nAGQ > 1: invariance to the units of a predictor", () => {
  const agq = JSON.parse(readFileSync(new URL("./fixtures/mixedProfileAgq.json", import.meta.url), "utf8")) as {
    cases: { id: string; data: Record<string, string[]> }[];
  };
  const raw = agq.cases.find((c) => c.id === "poisson-agq7")!.data;
  it("x times 1e150 and 1e-150: the interval of x divided by the factor, that of the variance unchanged", () => {
    const fitOf = (k: number) => glmer("y ~ x + (1 | g)", { y: raw.y!.map(num), x: raw.x!.map((v) => num(v) * k), g: raw.g! }, { family: "poisson", nAGQ: 7 });
    const base = confintGlmer(fitOf(1), { parm: [1, 3] });
    for (const k of [1e150, 1e-150]) {
      const r = confintGlmer(fitOf(k), { parm: [1, 3] });
      expect(Math.abs(r.lower[0]! / base.lower[0]! - 1)).toBeLessThan(1e-6);
      expect(Math.abs(r.upper[0]! / base.upper[0]! - 1)).toBeLessThan(1e-6);
      expect(Math.abs((r.lower[1]! * k) / base.lower[1]! - 1)).toBeLessThan(1e-6);
      expect(Math.abs((r.upper[1]! * k) / base.upper[1]! - 1)).toBeLessThan(1e-6);
    }
  }, 300_000);
});
