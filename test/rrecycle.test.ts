// Recycling of distribution parameters in the r functions (1.48.0 B1, D0612), against oracle/rrecycle.R.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  rbeta, rbinom, rcauchy, rchisq, rexp, rf, rgamma, rgeom, rhyper, rlnorm, rlogis, rnbinom, rnorm, rpois, rsignrank, rt,
  runif, rweibull, rwilcox, setSeed,
} from "../src/index.js";
import { rinvgamma, rkumar, rlaplace, rpareto, rtriang } from "../src/random/extra.js";

const fx = JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/rrecycle.json", import.meta.url)), "utf8")) as {
  cases: Record<string, string[] | { error: string }>;
};
const cases: Record<string, () => number[]> = {
  rnorm_mean: () => rnorm(6, { mean: [0, 10, 100] }),
  rnorm_both: () => rnorm(7, { mean: [0, 10], sd: [1, 2, 3] }),
  rnorm_nan: () => rnorm(4, { sd: [1, -1] }),
  rnorm_empty: () => rnorm(3, { mean: [] }),
  runif_vec: () => runif(5, { min: [0, 10], max: [1, 20, 30] }),
  rexp_vec: () => rexp(5, { rate: [1, 10, 100] }),
  rlnorm_vec: () => rlnorm(4, { meanlog: [0, 1], sdlog: [1, 0.5, 2] }),
  rlogis_vec: () => rlogis(4, { location: [0, 5], scale: [1, 2, 3] }),
  rcauchy_vec: () => rcauchy(4, { location: [0, 5], scale: [1, 2, 3] }),
  rweibull_vec: () => rweibull(5, [1, 2], { scale: [1, 3, 5] }),
  rgamma_shape: () => rgamma(5, [0.5, 2, 10]),
  rgamma_rate: () => rgamma(5, [1, 3], { rate: [1, 2, 3] }),
  rgamma_scale: () => rgamma(5, 2, { scale: [1, 4] }),
  rchisq_df: () => rchisq(5, [1, 5, 50]),
  rchisq_ncp: () => rchisq(5, [1, 5], { ncp: [0, 1, 3] }),
  rt_df: () => rt(5, [3, 10, 30]),
  rt_ncp: () => rt(4, [3, 10], { ncp: [0, 1] }),
  rt_ncp_scalar: () => rt(4, [3, 10], { ncp: 1 }),
  rf_df: () => rf(5, [2, 5], [3, 10, 20]),
  rf_ncp: () => rf(4, [2, 5], 8, { ncp: [0, 1, 3] }),
  rbeta_shape: () => rbeta(5, [1, 2], [0.5, 3, 10]),
  rbeta_ncp: () => rbeta(4, [1, 2], 3, { ncp: [1, 2, 3] }),
  rbinom_vec: () => rbinom(6, [5, 20, 100], [0.1, 0.5]),
  rpois_vec: () => rpois(6, [0.5, 5, 50, 500]),
  rgeom_vec: () => rgeom(5, [0.1, 0.5, 0.9]),
  rnbinom_mu: () => rnbinom(5, [1, 5], { mu: [1, 10, 100] }),
  rnbinom_prob: () => rnbinom(5, [1, 5], { prob: [0.2, 0.5, 0.8] }),
  rhyper_vec: () => rhyper(5, [5, 20], [10, 30, 50], [4, 10]),
  rsignrank_vec: () => rsignrank(5, [5, 10, 20]),
  rwilcox_vec: () => rwilcox(5, [3, 6], [4, 8, 12]),
};

describe("r functions recycle vector parameters as R", () => {
  for (const [id, f] of Object.entries(cases)) {
    it(id, () => {
      const want = fx.cases[id]!;
      setSeed(1);
      if (!Array.isArray(want)) {
        expect(() => f()).toThrow();
        return;
      }
      const got = f();
      expect(got.length).toBe(want.length);
      want.forEach((w, i) => {
        if (w === "NA" || w === "NaN") expect(got[i]).toBeNaN();
        else expect(got[i]).toBeCloseTo(Number(w), 12);
      });
    });
  }
});

describe("recycling in the extension distributions equals one draw after another", () => {
  const one = (g: (i: number) => number[], n: number): number[] => Array.from({ length: n }, (_, i) => g(i)[0]!);
  const t = (name: string, vec: () => number[], seq: (i: number) => number[], n: number): void => {
    it(name, () => {
      setSeed(5);
      const a = vec();
      setSeed(5);
      expect(a).toEqual(one(seq, n));
    });
  };
  t("rinvgamma", () => rinvgamma(5, [2, 3], { beta: [1, 2, 3] }), (i) => rinvgamma(1, [2, 3][i % 2]!, { beta: [1, 2, 3][i % 3]! }), 5);
  t("rkumar", () => rkumar(4, [1, 2], [3, 4, 5]), (i) => rkumar(1, [1, 2][i % 2]!, [3, 4, 5][i % 3]!), 4);
  t("rpareto", () => rpareto(4, { a: [1, 2], b: 3 }), (i) => rpareto(1, { a: [1, 2][i % 2]!, b: 3 }), 4);
  t("rtriang", () => rtriang(4, { a: [0, 1], c: [0.5, 1.5] }), (i) => rtriang(1, { a: [0, 1][i % 2]!, c: [0.5, 1.5][i % 2]! }), 4);
  t("rlaplace", () => rlaplace(4, { mu: [0, 5] }), (i) => rlaplace(1, { mu: [0, 5][i % 2]! }), 4);
});
