// The cases of the distributions, the random numbers and the special functions (src/rcode/distributions.ts).
//
// Written for rStats.js.

import { ref, type AreaCase } from "./area.js";

const NUMBERS = { r: "function(x) as.vector(x)", js: (r: unknown) => r };
const make = (fn: string, id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${id}`, fn, args, ...NUMBERS, ...more });

/** The values, the parameters by place and those by name */
const FAMILIES: Record<string, { x: number[]; at?: number[]; named?: Record<string, number>[]; tolerance?: number }> = {
  beta: { x: [0.1, 0.5, 0.93], at: [2, 3.5], named: [{ ncp: 1.2 }], tolerance: 1e-6 },
  binom: { x: [0, 3, 7], at: [10, 0.35] },
  cauchy: { x: [-1.5, 0.2, 4], named: [{ location: 1, scale: 2 }] },
  chisq: { x: [0.4, 2, 9.5], at: [3], named: [{ ncp: 1.5 }], tolerance: 1e-8 },
  exp: { x: [0, 0.7, 3], named: [{ rate: 2.5 }] },
  f: { x: [0.3, 1.2, 5], at: [4, 11], named: [{ ncp: 1.1 }], tolerance: 1e-7 },
  gamma: { x: [0.3, 1.8, 6], at: [2.2], named: [{ rate: 1.7 }, { scale: 0.6 }] },
  geom: { x: [0, 2, 9], at: [0.3] },
  hyper: { x: [0, 2, 4], at: [8, 12, 6] },
  invgamma: { x: [0.2, 0.9, 4], at: [2.5], named: [{ beta: 1.6 }] },
  kumar: { x: [0.1, 0.5, 0.9], at: [2, 3] },
  laplace: { x: [-2, 0.1, 3], named: [{ mu: 0.5, sigma: 1.4 }] },
  lnorm: { x: [0.3, 1, 5], named: [{ meanlog: 0.4, sdlog: 0.8 }] },
  logis: { x: [-2, 0.3, 4], named: [{ location: 0.5, scale: 1.3 }] },
  nbinom: { x: [0, 3, 8], at: [4], named: [{ prob: 0.4 }, { mu: 3.3 }] },
  norm: { x: [-1.96, 0.4, 3], named: [{ mean: 1, sd: 2.5 }] },
  pareto: { x: [1.2, 2, 8], named: [{ a: 2, b: 1.1 }] },
  pois: { x: [0, 3, 8], at: [3.7] },
  signrank: { x: [5, 20, 40], at: [10] },
  t: { x: [-2, 0.4, 3], at: [7], named: [{ ncp: 0.8 }], tolerance: 1e-8 },
  triang: { x: [-0.5, 0.2, 0.8], named: [{ a: -2, b: 3, c: 1 }] },
  unif: { x: [0.1, 0.5, 0.8], named: [{ min: -1, max: 2 }] },
  weibull: { x: [0.3, 1, 2.5], at: [1.6], named: [{ scale: 2 }] },
  wilcox: { x: [3, 15, 30], at: [6, 7] },
};
const probabilities = [0.03, 0.4, 0.95];

const families = Object.entries(FAMILIES).flatMap(([name, { x, at = [], named = [], tolerance = 1e-9 }]) => {
  // (nbinom needs prob or mu)
  const options = named.length === 0 ? [{}] : name === "nbinom" ? named : [{}, ...named];
  const more = { tolerance };
  return [
    ...options.flatMap((o, i) => [
      make(`d${name}`, `${i}`, [x, ...at, ...(Object.keys(o).length === 0 ? [] : [o])], more),
      make(`d${name}`, `log-${i}`, [x[1], ...at, { ...o, log: true }], more),
      make(`p${name}`, `${i}`, [x, ...at, ...(Object.keys(o).length === 0 ? [] : [o])], more),
      make(`p${name}`, `tails-${i}`, [x, ...at, { ...o, lowerTail: false, logP: true }], more),
      make(`q${name}`, `${i}`, [probabilities, ...at, ...(Object.keys(o).length === 0 ? [] : [o])], more),
      make(`q${name}`, `tails-${i}`, [-0.8, ...at, { ...o, lowerTail: false, logP: true }], more),
      make(`r${name}`, `${i}`, [5, ...at, ...(Object.keys(o).length === 0 ? [] : [o])], { seed: 11 + i, tolerance: 1e-9 }),
    ]),
    ...(at.length === 0 ? [] : [make(`p${name}`, "ref", [ref("x"), ...at.slice(0, -1), [at.at(-1)!, at.at(-1)!, at.at(-1)!], ...(name === "nbinom" ? [{ mu: 2 }] : [])], { values: { x } })]),
  ];
});

const corr = [[1, 0.3, 0.2], [0.3, 1, 0.5], [0.2, 0.5, 1]];
const sigma = [[2, 0.3], [0.3, 1.5]];
const MVT = { tolerance: 1e-4, js: (r: { value: number }) => r.value }; // (the integration)
const m = 6;
const z = [1, 2, 2, 3, 4, 4, 5, 6, 7, 7];
const seeded = (seed: number): Partial<AreaCase> => ({ seed });

export const distributionsCases: AreaCase[] = [
  ...families,
  ...["darcsine", "parcsine", "qarcsine"].flatMap((fn) => {
    const last = fn === "darcsine" ? { log: true } : { lowerTail: false, logP: true };
    const x = fn === "qarcsine" ? probabilities : [0.1, 0.5, 0.9];
    return [make(fn, "plain", [x]), make(fn, "ends", [fn === "qarcsine" ? x : [-0.5, 1, 2.5], { a: -1, b: 3 }]), make(fn, "options", [fn === "qarcsine" ? -0.8 : 1.4, { a: 1, b: 4, ...last }]), make(fn, "standard", [fn === "qarcsine" ? -0.8 : 0.4, last])];
  }),
  make("dmultinom", "plain", [[1, 2, 1], [0.2, 0.5, 0.3]]),
  make("dmultinom", "options", [[1, 2, 1], [2, 5, 3], { size: 4, log: true }]),
  make("ptukey", "plain", [[1.5, 3.5], 3, 12], { tolerance: 1e-7 }),
  make("ptukey", "options", [3.5, 4, 20, { nranges: 2, lowerTail: false, logP: true }], { tolerance: 1e-7 }),
  make("qtukey", "plain", [[0.5, 0.95], 3, 12], { tolerance: 1e-3 }),
  make("qtukey", "options", [-3, 4, 20, { nranges: 2, lowerTail: false, logP: true }], { tolerance: 1e-3 }),
  make("pbirthday", "plain", [23]),
  make("pbirthday", "options", [40, { classes: 300, coincident: 3 }]),
  make("qbirthday", "default", []),
  make("qbirthday", "plain", [0.9]),
  make("qbirthday", "options", [0.5, { classes: 300, coincident: 3 }]),
  make("psmirnov", "plain", [[0.2, 0.5, 0.7], [5, 7]]),
  make("psmirnov", "options", [0.4, [4, m], { z, alternative: "greater", exact: true, lowerTail: false }]),
  make("psmirnov", "limit", [[0.3, 0.6], [5, 7], { exact: false }]),
  make("psmirnov", "simulated", [0.4, [5, 7], { simulate: true, B: 300 }], seeded(3)),
  make("qsmirnov", "plain", [[0.2, 0.5, 0.9], [5, 7]]),
  make("qsmirnov", "options", [0.5, [4, m], { z, alternative: "less", exact: true }]),
  make("qsmirnov", "simulated", [0.4, [5, 7], { simulate: true, B: 300 }], seeded(3)),
  make("rsmirnov", "plain", [4, [5, 7]], seeded(4)),
  make("rsmirnov", "options", [4, [4, m], { z, alternative: "greater" }], seeded(5)),
  make("pbvnorm", "plain", [[-1, -0.5], [1.2, 2], 0.4], { tolerance: 1e-7 }),
  make("pmvnorm", "corr", [[-1, -2, -1.5], [1, 2, 0.5], { corr }], { ...MVT, seed: 1 }),
  make("pmvnorm", "sigma", [[-1, -2], [1, 2], { sigma, abseps: 1e-5, maxpts: 50000 }], { ...MVT, seed: 1 }),
  make("pmvt", "corr", [[-1, -2, -1.5], [1, 2, 0.5], 7, { corr }], { ...MVT, seed: 1 }),
  make("pmvt", "sigma", [[-1, -2], [1, 2], 5, { sigma, abseps: 1e-5, maxpts: 50000 }], { ...MVT, seed: 1 }),
  make("qmvnorm", "corr", [0.9, { corr }], { tolerance: 1e-3, seed: 1 }),
  make("qmvnorm", "sigma", [0.9, { sigma, tail: "lower.tail", abseps: 1e-5, maxpts: 50000 }], { tolerance: 1e-3, seed: 1 }),
  make("qmvt", "corr", [0.9, 7, { corr }], { tolerance: 1e-3, seed: 1 }),
  make("qmvt", "sigma", [0.9, 7, { sigma, tail: "upper.tail", abseps: 1e-5, maxpts: 50000 }], { tolerance: 1e-3, seed: 1 }),
  make("mvrnorm", "plain", [3, [1, 2], sigma, { tol: 1e-7 }], { ...seeded(6), r: "function(x) t(x)" }),
  make("rmultinom", "plain", [3, 12, [0.2, 0.5, 0.3]], seeded(7)),
  make("rnegbin", "plain", [5, 3, 1.5], seeded(8)),
  make("rnegbin", "arrays", [3, [1, 5, 9], [2, 2, 1]], seeded(8)),
  make("rWishart", "plain", [2, 5, sigma], seeded(9)),
  make("r2dtable", "plain", [2, [5, 7], [4, 3, 5]], { ...seeded(10), r: "function(x) unlist(lapply(x, t))" }),
  make("sampleInt", "plain", [10], seeded(11)),
  make("sampleInt", "options", [10, { size: 4, replace: true, prob: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }], seeded(12)),
  make("sample", "plain", [[3, 1, 4, 1, 5]], seeded(13)),
  make("sample", "options", [ref("x"), { size: 6, replace: true, prob: [1, 2, 3] }], { ...seeded(14), values: { x: [3.5, 1.25, 4] } }),
  make("setSeed", "plain", [42], { r: "function(x) 1", js: () => 1 }),
  make("getRandomSeed", "plain", [], { ...seeded(15), r: "function(x) x[1:20]", js: (r: ArrayLike<number>) => Array.from(r).slice(0, 20) }),
  make("setRandomSeed", "plain", [[10407, 1, 2, 3, 4, 5, 6]], { r: "function(x) { u <- .Random.seed; RNGkind('Mersenne-Twister'); u }", js: () => [10407, 1, 2, 3, 4, 5, 6] }),
  make("nextRNGStream", "plain", [[10407, 1, 2, 3, 4, 5, 6]], { js: (r: ArrayLike<number>) => Array.from(r) }),
  make("nextRNGSubStream", "plain", [[10407, 1, 2, 3, 4, 5, 6]], { js: (r: ArrayLike<number>) => Array.from(r) }),
  make("RNGkind", "plain", [{ kind: "default", normalKind: "default", sampleKind: "default" }], { r: "function(x) 1", js: () => 1 }),
];

export const specialCases: AreaCase[] = [
  ...["besselI", "besselJ", "besselK", "besselY"].flatMap((fn) => [make(fn, "plain", [2.5, 1.5]), ...(fn === "besselI" || fn === "besselK" ? [make(fn, "scaled", [2.5, 0.3, { exponScaled: true }])] : [])]),
  ...["beta", "lbeta"].map((fn) => make(fn, "plain", [2.5, 0.7])),
  ...["choose", "lchoose"].flatMap((fn) => [make(fn, "plain", [7, 3]), make(fn, "fraction", [7.5, 3, { rCompatible: true }])]),
  ...["factorial", "lfactorial", "gamma", "lgamma", "digamma", "trigamma"].flatMap((fn) => [make(fn, "plain", [4.3]), make(fn, "ref", [ref("x")], { values: { x: [0.4] }, args: [0.4], codeArgs: [ref("x")] })]),
  make("psigamma", "plain", [2.2]),
  make("psigamma", "derivative", [2.2, 3]),
  make("erfinv", "plain", [0.4], { tolerance: 1e-8 }),
  make("erfcinv", "plain", [0.4], { tolerance: 1e-8 }),
  make("gammainc", "plain", [2, 3], { r: "function(x) x[c('lowinc', 'uppinc')]", js: (r: { lower: number; upper: number }) => [r.lower, r.upper] }),
  ...["erf", "erfc", "log1pexp", "log1pmx", "lgamma1p"].flatMap((fn) => [make(fn, "plain", [0.35]), make(fn, "negative", [-0.6])]),
  make("erf", "small", [1e-9]),
  make("erf", "zero", [0]),
  make("erfc", "large", [12]),
  make("log1pexp", "large", [800]),
  make("log1mexp", "plain", [0.7]),
  make("log1mexp", "small", [1e-12]),
  make("perm", "plain", [9, 4]),
];
