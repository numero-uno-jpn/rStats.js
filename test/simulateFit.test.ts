// simulate() of lm, glm and glm.nb fits and rnegbin (1.48.0 B1, W8), against oracle/simulateFit.R.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { glm, lm, rnegbin, runif, setSeed } from "../src/index.js";
import { glmNb, simulateGlm, simulateLm } from "../src/entries/regression.js";

const fx = (JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/simulateFit.json", import.meta.url)), "utf8")) as { cases: Record<string, string[]> }).cases;
const d = {
  x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], y: [1.1, 2.3, 2.8, 4.5, 4.9, 6.2, 7.1, 7.8, 9.4, 9.9], w: [1, 2, 1, 2, 1, 2, 1, 2, 1, 2],
  yc: [1, 0, 3, 2, 5, 4, 9, 8, 14, 20], yb: [0, 0, 0, 1, 0, 1, 1, 0, 1, 1], pr: [0.1, 0.2, 0.2, 0.4, 0.5, 0.5, 0.7, 0.6, 0.9, 0.9],
  n: [5, 10, 5, 10, 5, 10, 5, 10, 5, 10], ynb: [1, 0, 6, 2, 12, 3, 20, 4, 30, 9],
};
const same = (id: string, got: number[]): void => {
  const want = fx[id]!;
  expect(got.length).toBe(want.length);
  want.forEach((s, i) => {
    if (s === "NA" || s === "NaN") expect(got[i]).toBeNaN();
    else expect(Math.abs(got[i]! - Number(s))).toBeLessThanOrEqual(1e-12 * Math.max(1, Math.abs(Number(s))));
  });
};
const sim = (f: { length: number } & ArrayLike<number[]>): number[] => Array.from(f).flat();
const opts = { nsim: 3, seed: 1 };

describe("simulate of fits, against R", () => {
  it("lm", () => same("lm", sim(simulateLm(lm("y ~ x", d), opts))));
  it("lm with weights", () => same("lm_w", sim(simulateLm(lm("y ~ x", d, { weights: d.w }), opts))));
  it("lm with a weight of 0 (that row NaN)", () => same("lm_w0", sim(simulateLm(lm("y ~ x", d, { weights: [1, 0, 1, 1, 1, 1, 1, 1, 1, 1] }), opts))));
  it("glm gaussian", () => same("glm_gauss", sim(simulateGlm(glm("y ~ x", d), opts))));
  it("glm gaussian with weights", () => same("glm_gauss_w", sim(simulateGlm(glm("y ~ x", d, { weights: d.w }), opts))));
  it("glm gaussian with a log link and weights", () => same("glm_gauss_log_w", sim(simulateGlm(glm("y ~ x", d, { weights: d.w, family: "gaussian", link: "log" }), opts))));
  it("poisson", () => same("pois", sim(simulateGlm(glm("yc ~ x", d, { family: "poisson" }), opts))));
  it("poisson with weights ignores them, with a warning", () => {
    const s = simulateGlm(glm("yc ~ x", d, { family: "poisson", weights: d.w }), opts);
    same("pois_w", sim(s));
    expect(s.warnings).toEqual(["ignoring prior weights"]);
  });
  it("binomial 0/1", () => same("binom01", sim(simulateGlm(glm("yb ~ x", d, { family: "binomial" }), opts))));
  it("binomial proportions with sizes", () => same("binom_prop_w", sim(simulateGlm(glm("pr ~ x", d, { family: "binomial", weights: d.n }), opts))));
  it("negative binomial", () => same("nb", sim(simulateGlm(glmNb("ynb ~ x", d), opts))));
});

describe("rnegbin, against R", () => {
  const t = (id: string, f: () => number[]): void => {
    it(id, () => {
      setSeed(1);
      same(id, f());
    });
  };
  t("rnegbin_vec", () => rnegbin(6, [2, 5], 3));
  t("rnegbin_theta_vec", () => rnegbin(7, 4, [0.5, 2, 10]));
  t("rnegbin_mu0", () => rnegbin(6, [0, 4, 1], 2));
  t("rnegbin_neg", () => rnegbin(4, [-1, 4], 2));
  t("rnegbin_inf", () => rnegbin(3, 4, Infinity));
});

describe("simulate: seed, names and errors", () => {
  it("names and the state before the call restored after a seed", () => {
    const fit = glm("yc ~ x", d, { family: "poisson" });
    setSeed(9);
    const s = simulateGlm(fit, { nsim: 2, seed: 1 });
    expect(s.names).toEqual(["sim_1", "sim_2"]);
    const next = runif(1);
    setSeed(9);
    expect(runif(1)).toEqual(next);
  });
  it("rejects the families R needs another package for, and a bad nsim", () => {
    expect(() => simulateGlm(glm("y ~ x", d, { family: "Gamma" }))).toThrow(/not implemented/);
    expect(() => simulateLm(lm("y ~ x", d), { nsim: 0 })).toThrow(RangeError);
  });
});
