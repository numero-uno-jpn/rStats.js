// The distribution functions at degenerate parameters and the special functions at their poles against R (1.34.0, X3c;
// experiments/degenerate134c-dist.R, experiments/check134-X3c-log.md): a scale of 0 or Inf, a shape at the boundary,
// size 0, prob 0 or 1, df 0 or Inf, empty urns. For each case the density (and log), both tails and the log of the
// distribution function, the quantiles at 0, 0.25, 0.5 and 1 (both tails), and three variates after setSeed(42)
// followed by one runif (how many uniforms the variates used: CONTRIBUTING design rule 5). The distribution functions
// have no warnings (they return NaN for invalid parameters, design rule 1), so R's warnings are not compared.
import { describe, it } from "vitest";
import * as dist from "../src/entries/distributions.js";
import * as special from "../src/entries/special.js";
import { distributionFamilies } from "./helpers/properties.js";
import { experimentR } from "./helpers/experimentFixture.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134c-dist";
const P = [0, 0.25, 0.5, 1];
// the cases as the experiment defines them (its R list `cases`), rebuilt here from the names
const CASES: Record<string, { fn: string; args: Record<string, number>; x: number[]; r?: boolean; d?: boolean }> = {
  norm_sd0: { fn: "norm", args: { mean: 1, sd: 0 }, x: [0, 1, 2] },
  norm_sdInf: { fn: "norm", args: { mean: 1, sd: Infinity }, x: [-1, 1, 3] },
  lnorm_sdlog0: { fn: "lnorm", args: { meanlog: 0, sdlog: 0 }, x: [0.5, 1, 2] },
  unif_point: { fn: "unif", args: { min: 2, max: 2 }, x: [1, 2, 3] },
  exp_rateInf: { fn: "exp", args: { rate: Infinity }, x: [0, 1] },
  exp_rate0: { fn: "exp", args: { rate: 0 }, x: [0, 1] },
  logis_scale0: { fn: "logis", args: { location: 1, scale: 0 }, x: [0, 1, 2] },
  cauchy_scale0: { fn: "cauchy", args: { location: 1, scale: 0 }, x: [0, 1, 2] },
  weibull_scale0: { fn: "weibull", args: { shape: 2, scale: 0 }, x: [0, 1] },
  weibull_shapeInf: { fn: "weibull", args: { shape: Infinity, scale: 2 }, x: [1, 2, 3] },
  gamma_shape0: { fn: "gamma", args: { shape: 0, rate: 1 }, x: [0, 1] },
  gamma_scale0: { fn: "gamma", args: { shape: 2, scale: 0 }, x: [0, 1] },
  gamma_rateInf: { fn: "gamma", args: { shape: 2, rate: Infinity }, x: [0, 1] },
  gamma_shapeInf: { fn: "gamma", args: { shape: Infinity, rate: 1 }, x: [1, 1e300] },
  chisq_df0: { fn: "chisq", args: { df: 0 }, x: [0, 1] },
  chisq_df0_ncp: { fn: "chisq", args: { df: 0, ncp: 2 }, x: [0, 1, 3] },
  chisq_dfInf: { fn: "chisq", args: { df: Infinity }, x: [1, 1e300] },
  chisq_ncp0: { fn: "chisq", args: { df: 3, ncp: 0 }, x: [0, 1, 3] },
  t_dfInf: { fn: "t", args: { df: Infinity }, x: [-1, 0, 1.5] },
  t_dfInf_ncp: { fn: "t", args: { df: Infinity, ncp: 1 }, x: [-1, 0, 1.5] },
  t_ncp0: { fn: "t", args: { df: 3, ncp: 0 }, x: [-1, 0, 1.5] },
  f_df1Inf: { fn: "f", args: { df1: Infinity, df2: 5 }, x: [0.5, 1, 2] },
  f_df2Inf: { fn: "f", args: { df1: 4, df2: Infinity }, x: [0.5, 1, 2] },
  f_bothInf: { fn: "f", args: { df1: Infinity, df2: Infinity }, x: [0.5, 1, 2] },
  beta_a0: { fn: "beta", args: { shape1: 0, shape2: 2 }, x: [0, 0.5, 1] },
  beta_b0: { fn: "beta", args: { shape1: 2, shape2: 0 }, x: [0, 0.5, 1] },
  beta_both0: { fn: "beta", args: { shape1: 0, shape2: 0 }, x: [0, 0.5, 1] },
  beta_aInf: { fn: "beta", args: { shape1: Infinity, shape2: 2 }, x: [0, 0.5, 1] },
  beta_bothInf: { fn: "beta", args: { shape1: Infinity, shape2: Infinity }, x: [0.25, 0.5, 0.75] },
  binom_size0: { fn: "binom", args: { size: 0, prob: 0.3 }, x: [0, 1] },
  binom_prob0: { fn: "binom", args: { size: 5, prob: 0 }, x: [0, 1, 5] },
  binom_prob1: { fn: "binom", args: { size: 5, prob: 1 }, x: [0, 4, 5] },
  pois_lambda0: { fn: "pois", args: { lambda: 0 }, x: [0, 1] },
  pois_lambdaInf: { fn: "pois", args: { lambda: Infinity }, x: [0, 1] },
  geom_prob1: { fn: "geom", args: { prob: 1 }, x: [0, 1] },
  geom_prob0: { fn: "geom", args: { prob: 0 }, x: [0, 1] },
  nbinom_size0: { fn: "nbinom", args: { size: 0, prob: 0.5 }, x: [0, 1] },
  nbinom_prob1: { fn: "nbinom", args: { size: 3, prob: 1 }, x: [0, 1] },
  nbinom_mu0: { fn: "nbinom", args: { size: 3, mu: 0 }, x: [0, 1] },
  nbinom_size0_mu: { fn: "nbinom", args: { size: 0, mu: 2 }, x: [0, 1] },
  nbinom_sizeInf_mu: { fn: "nbinom", args: { size: Infinity, mu: 2 }, x: [0, 1, 3] },
  hyper_m0: { fn: "hyper", args: { m: 0, n: 5, k: 3 }, x: [0, 1] },
  hyper_n0: { fn: "hyper", args: { m: 5, n: 0, k: 3 }, x: [2, 3] },
  hyper_k0: { fn: "hyper", args: { m: 4, n: 5, k: 0 }, x: [0, 1] },
  hyper_kall: { fn: "hyper", args: { m: 4, n: 5, k: 9 }, x: [3, 4, 5] },
  signrank_n0: { fn: "signrank", args: { n: 0 }, x: [0, 1] },
  signrank_n1: { fn: "signrank", args: { n: 1 }, x: [0, 1, 2] },
  wilcox_m0: { fn: "wilcox", args: { m: 0, n: 4 }, x: [0, 1] },
  wilcox_both1: { fn: "wilcox", args: { m: 1, n: 1 }, x: [0, 1, 2] },
  tukey_dfInf: { fn: "tukey", args: { nmeans: 3, df: Infinity }, x: [0, 1, 3.3], r: false, d: false },
  tukey_nmeans2: { fn: "tukey", args: { nmeans: 2, df: 10 }, x: [0, 1, 3.15], r: false, d: false },
  tukey_nmeans1: { fn: "tukey", args: { nmeans: 1, df: 10 }, x: [0, 1], r: false, d: false },
};
/** The positional parameters of each family (the others go in the options), as the property tests call them */
const POSITIONAL = new Map<string, readonly string[]>();
for (const f of distributionFamilies) if (!POSITIONAL.has(f.fn)) POSITIONAL.set(f.fn, f.positional);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const D = dist as unknown as Record<string, (...a: any[]) => any>;
const callDist = (pre: string, fn: string, first: number | number[], args: Record<string, number>, extra: Record<string, unknown> = {}): number[] => {
  const pos = POSITIONAL.get(fn)!;
  const opts: Record<string, unknown> = { ...extra };
  for (const [k, v] of Object.entries(args)) if (!pos.includes(k)) opts[k] = v;
  const f = D[`${pre}${fn}`]!;
  return [f(first, ...pos.map((k) => args[k]), opts)].flat() as number[];
};
const vec = (v: number[] | number): Fields => [v].flat() as unknown as Fields;

const cases: DegenerateCase[] = [];
const NOW = { warnings: false, tol: 1e-13 } as const;
// R's ptukey is accurate to about 8 digits and qtukey to about 4 (D0005): R's values within 1e-9 and 1e-6
const TUKEY_P = { warnings: false, tol: 1e-9 } as const;
const TUKEY_Q = { warnings: false, tol: 1e-6 } as const;
const add = (path: string, call: () => Fields, options: DegenerateCase["options"] = NOW): void => {
  cases.push({ path, call, options });
};
const recorded = experimentR(EXP).dist as Record<string, Record<string, unknown>>;
for (const [name, c] of Object.entries(CASES)) {
  if (!(name in recorded)) throw new Error(`no case ${name} in the experiment`);
  const [po, qo] = c.fn === "tukey" ? [TUKEY_P, TUKEY_Q] : [NOW, NOW];
  add(`dist.${name}.p`, () => vec(callDist("p", c.fn, c.x, c.args)), po);
  add(`dist.${name}.pu`, () => vec(callDist("p", c.fn, c.x, c.args, { lowerTail: false })), po);
  add(`dist.${name}.plog`, () => vec(callDist("p", c.fn, c.x, c.args, { logP: true })), po);
  add(`dist.${name}.q`, () => vec(callDist("q", c.fn, P, c.args)), qo);
  add(`dist.${name}.qu`, () => vec(callDist("q", c.fn, P, c.args, { lowerTail: false })), qo);
  if (c.d !== false) {
    add(`dist.${name}.d`, () => vec(callDist("d", c.fn, c.x, c.args)));
    add(`dist.${name}.dlog`, () => vec(callDist("d", c.fn, c.x, c.args, { log: true })));
  }
  if (c.r !== false) {
    add(`dist.${name}.r`, () => {
      dist.setSeed(42);
      const v = callDist("r", c.fn, 3, c.args);
      return vec([...v, ...dist.runif(1)]);
    });
  }
}
const S = special;
add("special.gamma_0", () => vec([S.gamma(0), S.gamma(-0)]));
add("special.gamma_negint", () => vec([S.gamma(-1), S.gamma(-2)]));
add("special.lgamma_0", () => vec(S.lgamma(0)));
add("special.lgamma_negint", () => vec(S.lgamma(-3)));
add("special.beta_0", () => vec(S.beta(0, 2)));
add("special.beta_00", () => vec(S.beta(0, 0)));
add("special.lbeta_0", () => vec(S.lbeta(0, 2)));
add("special.lbeta_Inf", () => vec(S.lbeta(Infinity, 2)));
add("special.choose_00", () => vec(S.choose(0, 0)));
add("special.choose_neg_k", () => vec(S.choose(5, -1)));
add("special.choose_neg_n", () => vec(S.choose(-1, 3)));
add("special.choose_k_gt_n", () => vec(S.choose(3, 5)));
add("special.lchoose_00", () => vec(S.lchoose(0, 0)));
add("special.lchoose_k_gt_n", () => vec(S.lchoose(3, 5)));
add("special.factorial_0", () => vec(S.factorial(0)));
add("special.factorial_neg", () => vec(S.factorial(-1)));
add("special.lfactorial_0", () => vec(S.lfactorial(0)));
add("special.digamma_0", () => vec(S.digamma(0)));
add("special.digamma_negint", () => vec(S.digamma(-2)));
add("special.trigamma_0", () => vec(S.trigamma(0)));
add("special.psigamma_0_d2", () => vec(S.psigamma(0, 2)));
add("special.besselI_0", () => vec([S.besselI(0, 0), S.besselI(0, 1), S.besselI(0, 0.5)]));
add("special.besselK_0", () => vec([S.besselK(0, 0), S.besselK(0, 1)]));
add("special.besselJ_0", () => vec([S.besselJ(0, 0), S.besselJ(0, 1), S.besselJ(0, 2.5)]));
add("special.besselY_0", () => vec([S.besselY(0, 0), S.besselY(0, 1)]));
add("special.besselI_Inf", () => vec([S.besselI(Infinity, 0), S.besselI(Infinity, 0, { exponScaled: true })]));
add("special.besselK_Inf", () => vec(S.besselK(Infinity, 1)));
add("special.besselJ_Inf", () => vec(S.besselJ(Infinity, 0)));

const known: Record<string, string> = {
  "dist.norm_sdInf.q": "the median of an infinite scale is the location, the limit (D0361; R: Inf * 0 = NaN)",
  "dist.norm_sdInf.qu": "as dist.norm_sdInf.q (D0361)",
  "dist.gamma_scale0.q": "a scale of 0 defines no gamma distribution: NaN also at p = 0 and 1, as dgamma and pgamma (D0476; R 0 and Inf there)",
  "dist.gamma_scale0.qu": "as dist.gamma_scale0.q (D0476)",
  "dist.gamma_rateInf.q": "rate Inf is scale 0 (D0476)",
  "dist.gamma_rateInf.qu": "rate Inf is scale 0 (D0476)",
  "dist.chisq_dfInf.p": "pchisq(q, Inf) with 0 < q < 2 is the limit 0 (D0420; R NaN)",
  "dist.chisq_dfInf.pu": "the limit 1 (D0420)",
  "dist.chisq_dfInf.plog": "the limit log 0 = -Inf (D0420)",
  "dist.t_dfInf_ncp.r": "rt(n, Inf, ncp) is the limit N(ncp, 1) with R's draws (D0281; R NaN)",
  "dist.beta_both0.qu": "Beta(0, 0) (mass 1/2 at 0 and at 1): the upper-tail quantile of 0.25 is 1; R gives 0, the lower-tail answer (proposed difference, R's lower.tail = FALSE ignored for shapes 0, 0)",
  "dist.tukey_nmeans1.p": "nmeans < 2 is NaN at every q (D0580); R returns 0 at q <= 0 before it checks nmeans (proposed addition to D0580)",
  "dist.tukey_nmeans1.pu": "as dist.tukey_nmeans1.p (D0580)",
  "dist.tukey_nmeans1.plog": "as dist.tukey_nmeans1.p (D0580)",
};

describe("distribution and special functions at degenerate parameters against R (degenerate134c-dist)", () => {
  it("has every case of the experiment", () => {
    const missing = Object.keys(recorded).filter((n) => !(n in CASES));
    if (missing.length > 0) throw new Error(`cases of the experiment not run: ${missing.join(", ")}`);
  });
  it("agrees with R or differs only where listed", () => {
    checkDegenerate(EXP, cases, known);
  });
});
