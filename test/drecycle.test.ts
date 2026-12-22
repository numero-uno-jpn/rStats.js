// Recycling of distribution parameters in the d, p and q functions (1.48.0 B10c, D0612), against oracle/drecycle.R, and every
// function against its own element-by-element scalar calls.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as S from "../src/index.js";
import {
  dbeta, dbinom, dcauchy, dchisq, df, dexp, dgamma, dgeom, dhyper, dlnorm, dlogis, dnbinom, dnorm, dpois, dsignrank, dt, dunif,
  dweibull, dwilcox, pbeta, pbinom, pcauchy, pchisq, pexp, pf, pgamma, pgeom, phyper, plnorm, plogis, pnbinom, pnorm, ppois,
  psignrank, pt, ptukey, punif, pweibull, pwilcox, qbeta, qbinom, qcauchy, qchisq, qexp, qf, qgamma, qgeom, qhyper, qlnorm,
  qlogis, qnbinom, qnorm, qpois, qsignrank, qt, qtukey, qunif, qweibull, qwilcox,
} from "../src/index.js";

const fx = JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/drecycle.json", import.meta.url)), "utf8")) as {
  cases: Record<string, string[]>;
};
const cases: Record<string, () => number[] | Float64Array> = {
  pnorm_both: () => pnorm([-1, 0, 1, 2, 3], { mean: [0, 10], sd: [1, 2, 3] }),
  pnorm_scalar_x: () => pnorm(1, { mean: [0, 10], sd: [1, 2, 3] }),
  pnorm_upper: () => pnorm([1, 2], { mean: [0, 1, 2], lowerTail: false }),
  pnorm_logp: () => pnorm([1, 2, 3], { sd: [1, 2], logP: true }),
  dnorm_both: () => dnorm([-1, 0, 1, 2], { mean: [0, 1, 2], sd: [1, 2], log: true }),
  qnorm_both: () => qnorm([0.1, 0.5, 0.9], { mean: [0, 10], sd: [1, 2, 3] }),
  pnorm_nan: () => pnorm([1, 2], { sd: [1, -1] }),
  pnorm_empty_param: () => pnorm(1, { mean: [] }),
  pnorm_empty_x: () => pnorm([], { mean: 1 }),
  pnorm_len1: () => pnorm(1, { mean: 0.5, sd: [2] }),
  pnorm_na: () => pnorm(([1, null, 3] as unknown as number[]), { mean: [0, null] as unknown as number[] }),
  dgamma_both: () => dgamma([0.5, 1, 2, 3], [1, 2], { rate: [1, 2, 3] }),
  pgamma_scale: () => pgamma([0.5, 1, 2], 2, { scale: [1, 4] }),
  qgamma_both: () => qgamma([0.1, 0.5, 0.9], [0.5, 2, 10], { scale: [1, 2] }),
  dbeta_both: () => dbeta([0.1, 0.3, 0.5, 0.9], [1, 2], [0.5, 3, 10]),
  pbeta_ncp: () => pbeta([0.2, 0.5, 0.8], [1, 2], 3, { ncp: [1, 2, 3] }),
  qbeta_both: () => qbeta([0.1, 0.5, 0.9], [1, 2], [0.5, 3, 10]),
  dt_df: () => dt([-1, 0, 1, 2], [3, 10, 30]),
  pt_ncp: () => pt([-1, 0, 1, 2], [3, 10], { ncp: [0, 1, 2] }),
  qt_ncp: () => qt([0.1, 0.5, 0.9], [3, 10], { ncp: [0, 1] }),
  dchisq_ncp: () => dchisq([1, 2, 3, 4], [1, 5], { ncp: [0, 1, 3] }),
  pchisq_df: () => pchisq([1, 2, 3], [1, 5, 50]),
  qchisq_ncp: () => qchisq([0.1, 0.5, 0.9], [1, 5], { ncp: [0, 1, 3] }),
  df_ncp: () => df([0.5, 1, 2, 3], [2, 5], 8, { ncp: [0, 1, 3] }),
  pf_both: () => pf([0.5, 1, 2], [2, 5], [3, 10, 20]),
  qf_both: () => qf([0.1, 0.5, 0.9], [2, 5], [3, 10, 20]),
  dunif_both: () => dunif([0.5, 1.5, 2.5, 5], { min: [0, 1], max: [1, 2, 10] }),
  punif_both: () => punif([0.5, 1.5, 2.5, 5], { min: [0, 1], max: [1, 2, 10] }),
  qunif_both: () => qunif([0.1, 0.5, 0.9], { min: [0, 1], max: [1, 2, 10] }),
  dexp_rate: () => dexp([0.5, 1, 2, 3], { rate: [1, 10, 100] }),
  pexp_rate: () => pexp([0.5, 1, 2, 3], { rate: [1, 10, 100] }),
  qexp_rate: () => qexp([0.1, 0.5, 0.9], { rate: [1, 10] }),
  dlnorm_both: () => dlnorm([0.5, 1, 2, 3], { meanlog: [0, 1], sdlog: [1, 0.5, 2] }),
  plnorm_both: () => plnorm([0.5, 1, 2, 3], { meanlog: [0, 1], sdlog: [1, 0.5, 2] }),
  qlnorm_both: () => qlnorm([0.1, 0.5, 0.9], { meanlog: [0, 1], sdlog: [1, 0.5, 2] }),
  dweibull_both: () => dweibull([0.5, 1, 2, 3], [1, 2], { scale: [1, 3, 5] }),
  pweibull_both: () => pweibull([0.5, 1, 2, 3], [1, 2], { scale: [1, 3, 5] }),
  qweibull_both: () => qweibull([0.1, 0.5, 0.9], [1, 2], { scale: [1, 3, 5] }),
  dcauchy_both: () => dcauchy([-1, 0, 1, 2], { location: [0, 5], scale: [1, 2, 3] }),
  pcauchy_both: () => pcauchy([-1, 0, 1, 2], { location: [0, 5], scale: [1, 2, 3] }),
  qcauchy_both: () => qcauchy([0.1, 0.5, 0.9], { location: [0, 5], scale: [1, 2, 3] }),
  dlogis_both: () => dlogis([-1, 0, 1, 2], { location: [0, 5], scale: [1, 2, 3] }),
  plogis_both: () => plogis([-1, 0, 1, 2], { location: [0, 5], scale: [1, 2, 3] }),
  qlogis_both: () => qlogis([0.1, 0.5, 0.9], { location: [0, 5], scale: [1, 2, 3] }),
  ptukey_both: () => ptukey([2, 3, 4], [3, 4], [10, 20, 30]),
  qtukey_both: () => qtukey([0.5, 0.9, 0.95], [3, 4], [10, 20, 30]),
  dbinom_both: () => dbinom([0, 1, 2, 3, 4], [5, 20, 100], [0.1, 0.5]),
  pbinom_both: () => pbinom([0, 1, 2, 3, 4], [5, 20, 100], [0.1, 0.5], { lowerTail: false }),
  qbinom_both: () => qbinom([0.1, 0.5, 0.9], [5, 20, 100], [0.1, 0.5]),
  dpois_vec: () => dpois([0, 1, 2, 3], [0.5, 5, 50]),
  ppois_vec: () => ppois([0, 1, 2, 3], [0.5, 5, 50]),
  qpois_vec: () => qpois([0.1, 0.5, 0.9], [0.5, 5]),
  dgeom_vec: () => dgeom([0, 1, 2, 3], [0.1, 0.5, 0.9]),
  pgeom_vec: () => pgeom([0, 1, 2, 3], [0.1, 0.5, 0.9]),
  qgeom_vec: () => qgeom([0.1, 0.5, 0.9], [0.1, 0.5]),
  dnbinom_mu: () => dnbinom([0, 1, 2, 3], [1, 5], { mu: [1, 10, 100] }),
  pnbinom_prob: () => pnbinom([0, 1, 2, 3], [1, 5], { prob: [0.2, 0.5, 0.8] }),
  qnbinom_mu: () => qnbinom([0.1, 0.5, 0.9], [1, 5], { mu: [1, 10, 100] }),
  dhyper_vec: () => dhyper([0, 1, 2, 3], [5, 20], [10, 30, 50], [4, 10]),
  phyper_vec: () => phyper([0, 1, 2, 3], [5, 20], [10, 30, 50], [4, 10]),
  qhyper_vec: () => qhyper([0.1, 0.5, 0.9], [5, 20], [10, 30, 50], [4, 10]),
  dsignrank_vec: () => dsignrank([3, 5, 8], [5, 10, 20]),
  psignrank_vec: () => psignrank([3, 5, 8], [5, 10, 20]),
  qsignrank_vec: () => qsignrank([0.1, 0.5, 0.9], [5, 10, 20]),
  dwilcox_vec: () => dwilcox([3, 5, 8], [3, 6], [4, 8, 12]),
  pwilcox_vec: () => pwilcox([3, 5, 8], [3, 6], [4, 8, 12]),
  qwilcox_vec: () => qwilcox([0.1, 0.5, 0.9], [3, 6], [4, 8, 12]),
};

// R's recycled values equal R's scalar values (experiments/w148/b10c/02-scalar-check.R); these three differ from rStats.js's scalar
// functions by what the scalar algorithms already differ by (R's noncentral beta series stops at 1e-9; its ptukey and qtukey at
// eps 1e-4-ish iteration limits), not by the recycling
const tol: Record<string, number> = { pbeta_ncp: 1e-9, ptukey_both: 1e-11, qtukey_both: 1e-7 };

describe("d, p and q functions recycle vector parameters as R", () => {
  for (const [id, f] of Object.entries(cases)) {
    it(id, () => {
      const want = fx.cases[id]!;
      const got = f();
      const w = want.length === 1 && want[0] === "" ? [] : want;
      expect(got.length).toBe(w.length);
      w.forEach((s, i) => {
        if (s === "NA" || s === "NaN") expect(got[i]).toBeNaN();
        else expect(Math.abs(got[i]! - Number(s))).toBeLessThanOrEqual(tol[id] ?? 5e-13);
      });
    });
  }
});

type Spec = { x: number[]; pos?: number[][]; opt?: Record<string, number[]> };
// p and q arguments are probabilities; d and p use quantiles (kept inside every support)
const U = [0.2, 0.5, 0.7, 0.9];
const T = [0.3, 0.8, 1.5, 2.5];
const I = [0, 1, 2, 3];
const specs: Record<string, Spec> = {};
const fam = (names: [string, string, string], d: Spec["x"], rest: Omit<Spec, "x">): void => {
  specs[names[0]] = { x: d, ...rest };
  specs[names[1]] = { x: d, ...rest };
  specs[names[2]] = { x: U, ...rest };
};
fam(["dnorm", "pnorm", "qnorm"], T, { opt: { mean: [0, 1], sd: [1, 2, 3] } });
fam(["dlnorm", "plnorm", "qlnorm"], T, { opt: { meanlog: [0, 1], sdlog: [1, 2, 3] } });
fam(["dunif", "punif", "qunif"], T, { opt: { min: [0, 1], max: [3, 4, 5] } });
fam(["dexp", "pexp", "qexp"], T, { opt: { rate: [1, 2, 3] } });
fam(["dcauchy", "pcauchy", "qcauchy"], T, { opt: { location: [0, 1], scale: [1, 2, 3] } });
fam(["dlogis", "plogis", "qlogis"], T, { opt: { location: [0, 1], scale: [1, 2, 3] } });
fam(["dgamma", "pgamma", "qgamma"], T, { pos: [[1, 2]], opt: { rate: [1, 2, 3] } });
fam(["dweibull", "pweibull", "qweibull"], T, { pos: [[1, 2]], opt: { scale: [1, 2, 3] } });
fam(["dchisq", "pchisq", "qchisq"], T, { pos: [[1, 2, 3]], opt: { ncp: [0, 1] } });
fam(["dt", "pt", "qt"], T, { pos: [[3, 4, 5]], opt: { ncp: [0, 1] } });
fam(["df", "pf", "qf"], T, { pos: [[2, 3], [4, 5, 6]], opt: { ncp: [0, 1] } });
fam(["dbeta", "pbeta", "qbeta"], U, { pos: [[1, 2], [2, 3, 4]], opt: { ncp: [0, 1] } });
fam(["dpois", "ppois", "qpois"], I, { pos: [[0.5, 2, 5]] });
fam(["dgeom", "pgeom", "qgeom"], I, { pos: [[0.2, 0.5, 0.7]] });
fam(["dbinom", "pbinom", "qbinom"], I, { pos: [[4, 8], [0.2, 0.5, 0.7]] });
fam(["dnbinom", "pnbinom", "qnbinom"], I, { pos: [[2, 4]], opt: { prob: [0.3, 0.6, 0.8] } });
fam(["dhyper", "phyper", "qhyper"], I, { pos: [[6, 9], [5, 7, 8], [3, 4]] });
fam(["dsignrank", "psignrank", "qsignrank"], [3, 5, 8, 9], { pos: [[5, 8, 10]] });
fam(["dwilcox", "pwilcox", "qwilcox"], [3, 5, 8, 9], { pos: [[4, 5], [5, 6, 7]] });
fam(["dinvgamma", "pinvgamma", "qinvgamma"], T, { pos: [[2, 3]], opt: { beta: [1, 2, 3] } });
fam(["dkumar", "pkumar", "qkumar"], U, { pos: [[1, 2], [2, 3, 4]] });
fam(["dlaplace", "plaplace", "qlaplace"], T, { opt: { mu: [0, 1], sigma: [1, 2, 3] } });
fam(["dpareto", "ppareto", "qpareto"], T, { opt: { a: [0.2, 0.3], b: [1, 2, 3] } });
fam(["dtriang", "ptriang", "qtriang"], U, { opt: { a: [0, 0.1], b: [1, 1.5, 2], c: [0.4, 0.5] } });
fam(["darcsine", "parcsine", "qarcsine"], U, { opt: { a: [0, 0.1], b: [1, 1.5, 2] } });
specs.ptukey = { x: [2, 3, 4, 5], pos: [[3, 4], [10, 20, 30]] };
specs.qtukey = { x: U, pos: [[3, 4], [10, 20, 30]] };

describe("every d, p and q function equals its element-by-element scalar calls", () => {
  const all = S as unknown as Record<string, (x: unknown, ...a: unknown[]) => unknown>;
  for (const [name, sp] of Object.entries(specs)) {
    it(name, () => {
      const f = all[name]!;
      const pos = sp.pos ?? [];
      const opt = sp.opt ?? {};
      const lens = [sp.x.length, ...pos.map((v) => v.length), ...Object.values(opt).map((v) => v.length)];
      const n = Math.max(...lens);
      const args = (x: unknown, i: number | null): unknown[] => [
        x,
        ...pos.map((v) => (i === null ? v : v[i % v.length]!)),
        ...(Object.keys(opt).length === 0 ? [] : [Object.fromEntries(Object.entries(opt).map(([k, v]) => [k, i === null ? v : v[i % v.length]!]))]),
      ];
      const got = f(sp.x, ...args(sp.x, null).slice(1)) as number[];
      const want = Array.from({ length: n }, (_, i) => f(sp.x[i % sp.x.length]!, ...args(0, i).slice(1)) as number);
      expect(got).toEqual(want);
      // a Float64Array x gives a Float64Array, an empty parameter an empty result
      expect(f(Float64Array.from(sp.x), ...args(0, null).slice(1))).toBeInstanceOf(Float64Array);
      // numbers only: unchanged shape and value
      expect(typeof f(sp.x[0], ...args(0, 0).slice(1))).toBe("number");
    });
  }
  it("a vector of length 0 gives an empty result, logical options are not recycled", () => {
    expect(pnorm(1, { mean: [] })).toEqual([]);
    expect(pnorm([], { mean: 1 })).toEqual([]);
    expect(pnorm(Float64Array.of(1, 2), { mean: Float64Array.of(0, 1, 2) })).toBeInstanceOf(Float64Array);
    // lowerTail is never recycled: the length is that of mean
    expect(pnorm(1, { mean: [0, 1], lowerTail: false })).toHaveLength(2);
  });
});
