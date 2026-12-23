// The calls and known differences of the fuzz tests of silhouette, ckmeans, classIntervals, naiveBayes and
// naiveBayesPredict of /multivariate (1.38.0), shared by test/fuzz1351-multivariate-cluster.test.ts and
// test/fuzz1351-multivariate-clusteredge.test.ts. classIntervals runs from R's stream seeded as in the experiment
// (input rseed), and R's next runif after it (nextRunif) is compared too: the random state that its random styles
// (kmeans, bclust, the samples of fisher and jenks) leave. See test/helpers/fuzz.ts.
import { ckmeans, classIntervals, dist, naiveBayes, naiveBayesPredict, silhouette, type ClassIntervalsOptions, type NaiveBayesFit } from "../../src/entries/multivariate.js";
import { runif, setSeed } from "../../src/index.js";
import { nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./fuzz.js";

export type In = Record<string, unknown>;
export type Fields = Record<string, unknown>;
export const TOL = 1e-10;

export const arr = (v: unknown): unknown[] => (v === undefined || v === null ? [] : [v].flat());
export const num = (v: unknown): number => (v === "NA" || v === "NaN" || v === null ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));

// ---- silhouette
function silhouetteCall(i: In): Fields {
  const n = num(i.nrow);
  const d = dist(rows(i.x, n), { method: i.method as "euclidean", p: num(i.p) });
  const s = silhouette(nums(i.codes), d);
  if (s === null) return { na: true, warnings: [] };
  const q = s.siSummary;
  return {
    cluster: s.cluster, neighbor: s.neighbor, width: s.silWidth, avg: s.avgWidth, clusters: s.clusters,
    clusAvg: s.clusAvgWidths, sizes: s.clusSizes, summary: [q.min, q.q1, q.median, q.mean, q.q3, q.max], warnings: [],
  };
}

// ---- Ckmeans.1d.dp
function ckmeansCall(i: In, o: Record<string, unknown>): Fields {
  const k = i.k === null || i.k === undefined ? undefined : nums(i.k);
  const y = o.y === undefined ? undefined : Array.isArray(o.y) ? o.y.map(num) : num(o.y);
  const f = ckmeans(nums(i.x), k === undefined ? undefined : k.length === 1 ? k[0]! : [k[0]!, k[1]!], {
    ...(y === undefined ? {} : { y }),
    ...(o.method === undefined ? {} : { method: o.method as "linear" }),
    ...(o.estimateK === undefined ? {} : { estimateK: o.estimateK as "BIC" }),
  });
  return {
    cluster: f.cluster, centers: f.centers, withinss: f.withinss, size: f.size, totss: f.totss, totWithinss: f.totWithinss,
    betweenss: f.betweenss, bic: f.bic.map((b) => b.bic), warnings: f.warnings,
  };
}

// ---- classIntervals (checkFuzz hands the options through camelOptions: iter.max as iterMax; sd_m keeps its name)
const CI_OPTION: Record<string, keyof ClassIntervalsOptions> = {
  style: "style", intervalClosure: "intervalClosure", dataPrecision: "dataPrecision", warnSmallN: "warnSmallN", type: "type",
  sd_m: "sdM", thr: "thr", iqr_mult: "iqrMult", fixedBreaks: "fixedBreaks", method: "method", algorithm: "algorithm",
  "iter.max": "iterMax", nstart: "nstart", largeN: "largeN", samp_prop: "sampProp", warnLargeN: "warnLargeN", level: "level",
  scalest: "scalest", gridsize: "gridsize", "range.x": "rangeX", truncate: "truncate", "iter.base": "iterBase",
  "base.centers": "baseCenters", "hclust.method": "hclustMethod", rtimes: "rtimes",
  iterMax: "iterMax", rangeX: "rangeX", iterBase: "iterBase", baseCenters: "baseCenters", hclustMethod: "hclustMethod",
};
const CI_VECTORS = new Set(["sdM", "fixedBreaks", "rangeX"]);
function classIntervalsCall(i: In, o: Record<string, unknown>): Fields {
  const opts: Record<string, unknown> = {};
  for (const [r, v] of Object.entries(o)) {
    const key = CI_OPTION[r];
    if (key === undefined) throw new Error(`classIntervals: no option for R's ${r}`);
    opts[key] = CI_VECTORS.has(key) ? arr(v).map(num) : typeof v === "string" && /^[-+0-9.]/.test(v) ? Number(v) : v;
  }
  const x = arr(i.x).map((v) => (v === "NA" ? null : num(v)));
  setSeed(num(i.rseed));
  const r = classIntervals(x, i.n === null || i.n === undefined ? undefined : num(i.n), opts as ClassIntervalsOptions);
  return { brks: r.brks, nobs: r.nobs, closure: r.intervalClosure, nextRunif: (runif(1) as number[])[0], warnings: r.warnings };
}

// ---- naiveBayes and predict: R's columns (numbers as strings, NA as "NA"; logicals; strings) as a data frame
type Col = (number | string | boolean | null)[];
function frame(cols: Record<string, unknown>): Record<string, Col> {
  const out: Record<string, Col> = {};
  for (const [name, c] of Object.entries(cols)) {
    const v = arr(c);
    const numeric = v.some((x) => typeof x === "string" && /^[-+0-9.]|^-?Inf$/.test(x)) && v.every((x) => typeof x === "string" && (x === "NA" || x === "NaN" || /^[-+0-9.]|^-?Inf$/.test(x)));
    out[name] = v.map((x) => (x === null || x === "NA" ? null : numeric ? num(x) : (x as string | boolean)));
  }
  return out;
}
const levelsOf = (l: unknown): Record<string, string[]> => Object.fromEntries(Object.entries((l ?? {}) as Record<string, unknown>).map(([k, v]) => [k, arr(v).map(String)]));
function nbFields(m: NaiveBayesFit): Fields {
  const out: Fields = { apriori: m.apriori, predictors: m.predictors, warnings: m.warnings };
  for (const p of m.predictors) {
    const t = m.tables[p]!;
    // R's tables: classes x (mean, sd) or classes x levels, column-major
    out[`t_${p}`] = t.kind === "numeric" ? [...t.mean, ...t.sd] : t.levels.flatMap((_, j) => t.prob.map((row) => row[j]!));
  }
  return out;
}
function naiveBayesCall(i: In, o: Record<string, unknown>): Fields {
  const d = frame(i.data as Record<string, unknown>);
  const levels = levelsOf(i.levels);
  const laplace = o.laplace === undefined ? undefined : num(o.laplace);
  const opts = { levels, ...(laplace === undefined ? {} : { laplace }) };
  if (i.xy === true) {
    const { y, ...x } = d;
    return nbFields(naiveBayes(x, y!, opts));
  }
  return nbFields(naiveBayes("y ~ .", d, opts));
}
function predictCall(i: In, o: Record<string, unknown>): Fields {
  const fit = naiveBayes("y ~ .", frame(i.data as Record<string, unknown>), { levels: levelsOf(i.levels) });
  const nd = frame(i.newdata as Record<string, unknown>);
  const opts = {
    ...(o.threshold === undefined ? {} : { threshold: num(o.threshold) }),
    ...(o.eps === undefined ? {} : { eps: num(o.eps) }),
  };
  if (o.type === "raw") {
    const p = naiveBayesPredict(fit, nd, { ...opts, type: "raw" });
    return { raw: p.flat(), ncol: p[0]?.length ?? 0, warnings: [] };
  }
  return { class: naiveBayesPredict(fit, nd, opts), warnings: [] };
}

const ci: FuzzCall = { call: (i, o) => classIntervalsCall(i, o), options: { tol: TOL } };
export const CALLS: Record<string, FuzzCall> = {
  silhouette: { call: (i) => silhouetteCall(i), options: { tol: TOL } },
  "Ckmeans.1d.dp": { call: (i, o) => ckmeansCall(i, o), options: { tol: TOL } },
  classIntervals: ci,
  "classIntervals.quantile": ci,
  "classIntervals.sd": ci,
  "classIntervals.headtails": ci,
  "classIntervals.box": ci,
  "classIntervals.fixed": ci,
  "classIntervals.hclust": ci,
  "classIntervals.kmeans": ci,
  "classIntervals.fisher": ci,
  "classIntervals.dpih": ci,
  "classIntervals.bclust": ci,
  naiveBayes: { call: (i, o) => naiveBayesCall(i, o), options: { tol: TOL } },
  "predict.naiveBayes": { call: (i, o) => predictCall(i, o), options: { tol: TOL } },
};

export const has = (c: FuzzCase, axis: string): boolean => (c.axes ?? []).includes(axis);
export const scaled = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny");
export const rv = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
export const xHasNa = (c: FuzzCase): boolean => arr(c.input.x).includes("NA");
export const styleOf = (c: FuzzCase): string => String(c.opts.style ?? "quantile");

/**
 * fixedBreaks given: rStats.js's breaks are these, sorted; classInt throws them away where n (its default, Sturges' rule)
 * reaches the number of distinct values
 */
export const fixedKept = (c: FuzzCase, input: In = c.input): boolean => {
  if (styleOf(c) !== "fixed" || c.opts.fixedBreaks === undefined) return false;
  const b = arr(c.opts.fixedBreaks).map(num).sort((p, q) => p - q);
  const mine = arr(classIntervalsCall(input, { ...c.opts }).brks).map(num), r = arr(rv(c).brks).map(num);
  return mine.length === b.length && mine.every((v, i) => v === b[i]) && (r.length !== b.length || r.some((v, i) => v !== b[i]));
};
/**
 * Style quantile, type 1: the breaks that differ are at n i / k whole, where the type takes the value at that place
 * (ours) and R's the next one, i / k being a hair above
 */
export const wholeNp = (c: FuzzCase, input: In = c.input): boolean => {
  if (styleOf(c) !== "quantile" || Number(c.opts.type) !== 1) return false;
  const x = arr(input.x).map(num).filter((v) => Number.isFinite(v)).sort((p, q) => p - q);
  const mine = arr(classIntervalsCall(input, { ...c.opts }).brks).map(num), r = arr(rv(c).brks).map(num);
  const k = mine.length - 1;
  const at = mine.flatMap((v, i) => (v === r[i] ? [] : [i]));
  const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-12 * Math.abs(b);
  return r.length === mine.length && at.length > 0
    && at.every((i) => (x.length * i) % k === 0 ? near(mine[i]!, x[(x.length * i) / k - 1]!) && near(r[i]!, x[(x.length * i) / k]!) : near(mine[i]!, r[i]!));
};
export const D_WHOLE = "1.49.2: quantile of type 1 at a probability whose n p is whole (10 values, 3 / 5): the 6th value; R's 3 * (1 / 5) is a hair above 0.6 and gives the 7th";
/** Neither threshold nor eps given, and with e1071's threshold 0.001 given rStats.js predicts R's classes */
export const byThreshold = (c: FuzzCase, input: In = c.input): boolean =>
  c.opts.threshold === undefined && c.opts.eps === undefined && c.opts.type !== "raw"
  && String(predictCall(input, { ...c.opts, threshold: "0.001" }).class) === String(arr(rv(c).class));
export const D_FIXED = "1.49.2: style fixed with fixedBreaks: classInt throws the breaks away where the default number of classes reaches the number of distinct values (\"each different finite value is a separate class\"), although the style does not use n; rStats.js keeps them (checked here)";
export const D_UNDERFLOW = "1.49.2: a new value so far from a class that its normal density underflows to 0: e1071 replaces it by 0.001, more than the density in the nearer classes; rStats.js uses its logarithm (with threshold 0.001 given the classes are R's, checked here)";

export const KNOWN: KnownFuzz[] = [
  { fn: "classIntervals.quantile", when: (c) => wholeNp(c), reason: D_WHOLE },
  { fn: "classIntervals", when: (c) => fixedKept(c), reason: D_FIXED },
  { fn: "classIntervals.fixed", when: (c) => fixedKept(c), reason: D_FIXED },
  { fn: "predict.naiveBayes", when: (c) => byThreshold(c), reason: D_UNDERFLOW },
  {
    fn: "Ckmeans.1d.dp",
    when: (c) => xHasNa(c) && c.r.error === undefined,
    reason: "D1389 (r-fails): Ckmeans.1d.dp does not check for NA and returns NA centers, sums of squares and BIC; rStats.js refuses missing values",
  },
  {
    fn: "Ckmeans.1d.dp",
    when: (c) => new Set(arr(c.input.x)).size === 1 && Array.isArray(c.opts.y) && new Set(c.opts.y).size > 1,
    reason: "D1390 (r-bug): all values equal with unequal weights: Ckmeans.1d.dp's size is n times the first weight; rStats.js gives the sum of the weights",
  },
  {
    fn: "Ckmeans.1d.dp",
    when: (c) => scaled(c) && arr(rv(c).bic).some((v) => v === "NaN" || v === "Inf" || v === "-Inf"),
    reason: "D1396 (r-fails): values near 1e-299: Ckmeans.1d.dp's BIC is NaN or infinite (and its choice follows from it); rStats.js's BIC is that of the data times 2^1000 less 2 (sum of weights) 1000 log 2 (experiments/clusteredge-probe7)",
  },
  {
    fn: "naiveBayes",
    when: (c) => "ch" in (c.input.data as object) && num(c.opts.laplace ?? 0) > 0,
    reason: "D1391 (r-bug): a character predictor with laplace > 0: e1071 leaves the levels out of the denominator (probabilities summing past 1); rStats.js smooths it as a factor",
  },
  {
    fn: "naiveBayes",
    when: (c) => has(c, "scaleHuge") && Object.entries(rv(c)).some(([k, v]) => k.startsWith("t_") && arr(v).includes("Inf")),
    reason: "D0305 (r-fails): predictors near 1e300: R's sd overflows to Inf (its squares overflow); rStats.js's standard deviation is finite",
  },
  {
    fn: "silhouette",
    when: (c) => scaled(c),
    reason: "D0684 (design): points at 1e300 or 1e-300: R's dist overflows to Inf (silhouette stops: \"NA/NaN/Inf in foreign function call (arg 1)\") or underflows to 0 (other widths and neighbours); rStats.js's distances are finite",
  },
  {
    fn: "classIntervals",
    when: (c) => styleOf(c) === "hclust" && has(c, "scaleHuge") && /NA\/NaN\/Inf in foreign function call/.test(c.r.error ?? ""),
    reason: "D0684 (design): style hclust at 1e300: R's dist overflows to Inf and hclust stops; rStats.js clusters the finite distances",
  },
  {
    fn: "classIntervals",
    when: (c) => styleOf(c) === "kmeans" && has(c, "scaleHuge"),
    reason: "D1200 (r-fails): style kmeans near 1e300: R's squared distances overflow, so its clusters differ; rStats.js normalizes for the calculation",
  },
  {
    fn: "classIntervals",
    when: (c) => styleOf(c) === "sd" && has(c, "scaleTiny"),
    reason: "D0305 (r-fails): style sd at 1e-300: R's standard deviation underflows to 0 and its breaks collapse to one; rStats.js's is finite",
  },
  {
    fn: "classIntervals.fisher",
    when: (c) => styleOf(c) === "jenks" && has(c, "offset") && has(c, "pow2"),
    reason: "D1392 (r-inaccurate): jenks on values with a large common part (95.367 with differences near 1e-6): classInt loses the digits of its sums of squares and misses the optimum; rStats.js finds it",
  },
  {
    fn: "classIntervals.fisher",
    when: (c) => {
      const b = arr(rv(c).brks).map(num);
      const x = arr(c.input.x).filter((v) => v !== "NA").map(num);
      return b.some((v, i) => (i > 0 && v < b[i - 1]!) || v > Math.max(...x) || v < Math.min(...x));
    },
    reason: "D1393 (r-bug): classInt's fisher returned breaks out of order and far outside the data (±5e30 for values near 1e-5); rStats.js returns the optimal breaks",
  },
];

