// 1.29.0: the influence diagnostics of lm and glm against R 4.6 (experiments/core129-influence.json, core129-log.md 1, 7)
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lm } from "../src/models/lm.js";
import { glm } from "../src/models/glm.js";
import {
  glmCovratio, glmDfbeta, glmDfbetas, glmDffits, glmInfluence, glmInfluenceMeasures, glmRstudent,
  lmCovratio, lmDfbeta, lmDfbetas, lmDffits, lmInfluence, lmInfluenceMeasures, type InfluenceMeasures, type LmInfluence,
} from "../src/models/influenceMeasures.js";

const R = JSON.parse(readFileSync(new URL("../experiments/core129-influence.json", import.meta.url), "utf8"));

/** R's matrices come as rows (jsonlite) */
function close(got: number[] | number[][], want: unknown, tol: number): void {
  const g = (got as unknown[]).flat() as number[];
  const w = (want as unknown[]).flat().map((v) => (v === "NaN" || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : v)) as number[];
  expect(g.length).toBe(w.length);
  g.forEach((v, i) => {
    const t = w[i]!;
    if (Number.isNaN(t)) expect(v, `#${i}`).toBeNaN();
    else expect(Math.abs(v - t), `#${i}: ${v} vs ${t}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(t)));
  });
}

/** R's sigma(i) of a row with leverage 1 is sqrt(d / (d - 1)) s; rStats.js gives s (Choice 2, log 8) */
const SIGMA_HAT_ONE: Record<string, { row: number; d: number }> = { lm_hat_one: { row: 9, d: 6 } };

function checkAll(name: string, inf: LmInfluence, dfbeta: number[][], dfbetas: number[][], dffits: number[], cvr: number[], im: InfluenceMeasures, tol: number): void {
  const r = R[name];
  close(inf.hat, r.hat, tol);
  const sigma = (r.sigma as number[]).slice();
  const fix = SIGMA_HAT_ONE[name];
  if (fix) sigma[fix.row] = sigma[fix.row]! * Math.sqrt((fix.d - 1) / fix.d);
  close(inf.sigma, sigma, tol);
  close(inf.wtRes, r.wt_res, tol);
  close(inf.coefficients, r.coefficients, tol);
  close(dfbeta, r.dfbeta, tol);
  close(dfbetas, r.dfbetas, tol);
  close(dffits, r.dffits, tol);
  close(cvr, r.covratio, tol);
  // R's infmat: the dfb columns, dffit, cov.r, cook.d, hat (rows)
  const want = (r.im.infmat as number[][]).map((row) => row);
  const got = im.dfbetas.map((row, i) => [...row, im.dffit[i]!, im.covRatio[i]!, im.cookD[i]!, im.hat[i]!]);
  close(got, want, tol);
  const flags = got.map((_, i) => [...im.isInfluential.dfbetas[i]!, im.isInfluential.dffit[i], im.isInfluential.covRatio[i], im.isInfluential.cookD[i], im.isInfluential.hat[i]]);
  const wantFlags = (r.im.is_inf as (number | string)[][]).map((row) => row.map((v) => (v === "NA" ? null : v === 1)));
  expect(flags).toEqual(wantFlags);
}

const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const y = [2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1, 18.3, 30];
const z = [0.5, 1.7, 0.2, 2.2, 1.1, 0.9, 3.1, 0.4, 1.6, 2.5];
const xz = x.map((v, i) => [v, z[i]!]);

function lmCase(name: string, fit: ReturnType<typeof lm>, tol = 1e-12): void {
  it(name, () => checkAll(name, lmInfluence(fit), lmDfbeta(fit), lmDfbetas(fit), lmDffits(fit), lmCovratio(fit), lmInfluenceMeasures(fit), tol));
}

describe("lm influence measures against R", () => {
  lmCase("lm_basic", lm(xz, y));
  lmCase("lm_weights", lm(xz, y, { weights: [1, 2, 1, 0.5, 3, 1, 2, 1, 1, 4] }));
  lmCase("lm_zero_weight", lm(x, y, { weights: [1, 1, 1, 0, 1, 1, 1, 1, 1, 1] }));
  lmCase("lm_aliased", lm(x.map((v, i) => [v, 2 * v, z[i]!]), y));
  lmCase("lm_no_intercept", lm(xz, y, { intercept: false }));
  const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d"];
  lmCase("lm_hat_one", lm("y ~ g", { y, g }));
});

describe("one residual degree of freedom (Choice 1: NaN where sigma(i) has no value)", () => {
  it("lm_small", () => {
    const fit = lm([[1, 0], [2, 1], [3, 0], [4, 2]], [1, 3, 2, 5]);
    const r = R.lm_small;
    const inf = lmInfluence(fit);
    close(inf.hat, r.hat, 1e-12);
    close(inf.coefficients, r.coefficients, 1e-12);
    close(lmDfbeta(fit), r.dfbeta, 1e-12);
    expect(inf.sigma.every(Number.isNaN)).toBe(true);
    expect(lmDfbetas(fit).flat().every(Number.isNaN)).toBe(true);
    expect(lmDffits(fit).every(Number.isNaN)).toBe(true);
    expect(lmCovratio(fit).every(Number.isNaN)).toBe(true);
    const im = lmInfluenceMeasures(fit);
    expect(im.isInfluential.dffit.every((v) => v === null)).toBe(true);
    close(im.cookD, r.cooks, 1e-12);
  });
});

function glmCase(name: string, fit: ReturnType<typeof glm>, tol: number): void {
  it(name, () => {
    checkAll(name, glmInfluence(fit), glmDfbeta(fit), glmDfbetas(fit), glmDffits(fit), glmCovratio(fit), glmInfluenceMeasures(fit), tol);
    close(glmRstudent(fit), R[name].rstudent, tol);
  });
}

describe("glm influence measures against R 4.6", () => {
  const yb = [0, 0, 1, 0, 1, 1, 0, 1, 1, 1];
  const yc = [2, 3, 6, 7, 8, 9, 10, 12, 15, 20];
  glmCase("glm_binomial", glm(x, yb, { family: "binomial" }), 1e-10);
  glmCase("glm_poisson", glm(xz, yc, { family: "poisson" }), 1e-10);
  glmCase("glm_gamma", glm(x, y, { family: "Gamma", link: "log" }), 1e-10);
});
