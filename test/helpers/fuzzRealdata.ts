// The calls and the known differences of the comparison of experiments/fuzz135-realdata.R with R, shared by its test
// files (1.35.1 P3q: split over test/fuzz135-realdata*.test.ts to keep each under 40 s alone).
//
// Typical calls on the data sets of R and of the reference packages (1.34.1; experiments/fuzz135-realdata.R,
// experiments/check135-realdata-log.md): linear and generalized linear models with their tables and influence
// measures, aov with error strata, the one-way and two-sample tests, multiple comparisons, correlation, descriptive
// statistics, histograms and densities, tables (chi-squared, Fisher, Mantel-Haenszel, loglin), principal components,
// clustering, scaling, factor analysis, nls with the self-start models, the smoothers, the time-series models, the
// survival fits, meta-analysis and mixed models. The data sets are recorded once in the experiment's output
// ("datasets"); each case names its data set, and the rStats.js call builds the same data from it (a factor with R's
// order of levels, an ordered factor with contr.poly). Each case is one R call; see test/helpers/fuzz.ts.
import { readFileSync } from "node:fs";
import {
  anova,
  ansariTest,
  aov,
  aovSummary,
  bartlettTest,
  chisqTest,
  confint,
  corTest,
  coxph,
  escalc,
  factanal,
  fisherTest,
  flignerTest,
  friedmanTest,
  glm,
  glmAnova,
  glmCooksDistance,
  glmHatvalues,
  glmResiduals,
  glmRstandard,
  glmRstudent,
  glmSummary,
  ksTest,
  kruskalTest,
  lm,
  lmCooksDistance,
  lmCovratio,
  lmDfbetas,
  lmDffits,
  lmHatvalues,
  lmRstandard,
  lmRstudent,
  mantelhaenTest,
  mcnemarTest,
  onewayTest,
  pairwiseTTest,
  pairwiseWilcoxTest,
  rma,
  shapiroTest,
  survdiff,
  survfit,
  survreg,
  tTest,
  TukeyHSD,
  varTest,
  wilcoxTest,
  type GlmFamilySpec,
  type GlmFormulaResult,
  type LmFormulaResult,
} from "../../src/entries/tests.js";
import { loglin, nls, nlsSummary } from "../../src/entries/regression.js";
import { boxplotStats, cor, density, fivenum, hist, IQR, mad, quantile } from "../../src/entries/descriptive.js";
import { cmdscale, dist, hclust, princomp } from "../../src/entries/multivariate.js";
import { prcomp } from "../../src/entries/linalg.js";
import { loess, lowess, smoothSpline, supsmu } from "../../src/entries/smoothing.js";
import { acf, ar, arima, decompose, holtWinters, stl, structTS } from "../../src/entries/timeseries.js";
import { glmer, lmer } from "../../src/entries/mixed.js";
import { pnorm } from "../../src/entries/distributions.js";
import type { DataFrame } from "../../src/models/modelFrame.js";
import { camelOptions, checkFuzzPart, nums, onceEach, rows, type FuzzCall, type FuzzCase, type FuzzPart, type KnownFuzz } from "./fuzz.js";
import type { Fields } from "./degenerate.js";
import { experimentR } from "./experimentFixture.js";
import { FLIGNER_TIES, flignerSplitTies, groupsOf } from "./exactRanks.js";

export const EXP = "fuzz135-realdata";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Input = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

// ---- the data sets ----
interface RFactor { levels: string[] | string; ordered: boolean; codes: unknown }
type Dataset =
  | { kind: "frame"; columns: Record<string, unknown> }
  | { kind: "ts"; x: unknown; frequency: number; start: unknown }
  | { kind: "table"; counts: unknown; dim: number[] | number; names: string[] | string; levels: (string[] | string)[] }
  | { kind: "dist"; values: unknown; size: number }
  | { kind: "cov"; cov: unknown; n: number; p: number };
const OUTPUT = (process.env.FUZZ_FROM_EXPERIMENTS
  ? JSON.parse(readFileSync(new URL(`../../experiments/${EXP}.json`, import.meta.url), "utf8"))
  : experimentR(EXP)) as { datasets: Record<string, Dataset> };
const DATASETS = OUTPUT.datasets;

const strs = (v: unknown): string[] => [v].flat() as string[];
const isFactor = (v: unknown): v is RFactor => typeof v === "object" && v !== null && !Array.isArray(v) && "codes" in v;
function dataset<K extends Dataset["kind"]>(name: string, kind: K): Extract<Dataset, { kind: K }> {
  const d = DATASETS[name];
  if (d === undefined || d.kind !== kind) throw new Error(`no ${kind} data set ${name}`);
  return d as Extract<Dataset, { kind: K }>;
}
const columnsOf = (name: string): Record<string, unknown> => dataset(name, "frame").columns;
/** A numeric column (a factor as its codes, 1-based) */
const numCol = (name: string, col: string): number[] => {
  const v = columnsOf(name)[col];
  if (v === undefined) throw new Error(`${name} has no column ${col}`);
  return isFactor(v) ? nums(v.codes) : nums(v);
};
/** The labels of a factor column (null where missing) */
const labelsOf = (f: RFactor, prefix = false): (string | null)[] => {
  const lv = strs(f.levels);
  return nums(f.codes).map((c) => (Number.isNaN(c) ? null : prefix ? `${String(c).padStart(2, "0")}:${lv[c - 1]!}` : lv[c - 1]!));
};
/**
 * The data frame of a data set: numbers (NaN for R's NA), factors as their labels. `prefix` writes a factor's labels
 * after their code ("01:squamous") so that sorting them gives R's order of the levels (for the fits without a
 * `levels` option)
 */
function frame(name: string, prefix = false): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(columnsOf(name))) out[k] = isFactor(v) ? labelsOf(v, prefix) : nums(v);
  return out;
}
const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The factors of a data set that a formula uses (all of them for `~ .`) */
function formulaFactors(name: string, formula0: string): [string, RFactor][] {
  // (the variables only in Error() strata or random-effect terms take no contrasts)
  const formula = formula0.replace(/\+\s*Error\([^)]*(\([^)]*\))?[^)]*\)/g, "").replace(/\+\s*\([^()|]*\|[^()]*\)/g, "");
  const all = /~\s*\.(\s|$)/.test(formula);
  return Object.entries(columnsOf(name)).filter(
    (e): e is [string, RFactor] => isFactor(e[1]) && (all || new RegExp(`(^|[^A-Za-z0-9._])${escapeRe(e[0])}($|[^A-Za-z0-9._])`).test(formula)),
  );
}
/** R's order of the levels of the formula's factors, and contr.poly for the ordered ones */
function factorOptions(name: string, formula: string): { levels: Record<string, string[]>; contrasts?: Record<string, never> } {
  const levels: Record<string, string[]> = {};
  const contrasts: Record<string, never> = {};
  for (const [k, f] of formulaFactors(name, formula)) {
    levels[k] = strs(f.levels);
    if (f.ordered) contrasts[k] = "contr.poly" as never;
  }
  return Object.keys(contrasts).length > 0 ? { levels, contrasts } : { levels };
}
/** The grouping labels of a column: a factor's codes (in R's order of its levels), else the numbers themselves */
const groupCol = (name: string, col: string): number[] => numCol(name, col);

/** A table's counts (R's order, the first index fastest) and dimensions */
function tableOf(name: string): { counts: number[]; dim: number[] } {
  const t = dataset(name, "table");
  return { counts: nums(t.counts), dim: [t.dim].flat() };
}
/** The margin of a table over the dimensions `keep` (1-based, in that order) */
function marginOf(name: string, keep: readonly number[]): { counts: number[]; dim: number[] } {
  const t = tableOf(name);
  const outDim = keep.map((k) => t.dim[k - 1]!);
  const out = new Array<number>(outDim.reduce((a, b) => a * b, 1)).fill(0);
  const idx = new Array<number>(t.dim.length).fill(0);
  for (let c = 0; c < t.counts.length; c++) {
    let o = 0;
    let s = 1;
    keep.forEach((k, j) => { o += idx[k - 1]! * s; s *= outDim[j]!; });
    out[o]! += t.counts[c]!;
    for (let j = 0; j < t.dim.length; j++) { if (++idx[j]! < t.dim[j]!) break; idx[j] = 0; }
  }
  return { counts: out, dim: outDim };
}
/** A two-way table (column-major counts) as rows */
const matrix2 = (t: { counts: number[]; dim: number[] }, offset = 0): number[][] =>
  Array.from({ length: t.dim[0]! }, (_, i) => Array.from({ length: t.dim[1]! }, (_, j) => t.counts[offset + i + j * t.dim[0]!]!));
/** The two-way table of a case: a margin, or a slice of the third dimension */
function table2(i: Input): number[][] {
  if (i.slice !== undefined) {
    const t = tableOf(i.data);
    return matrix2({ counts: t.counts, dim: t.dim.slice(0, 2) }, (i.slice - 1) * t.dim[0]! * t.dim[1]!);
  }
  return matrix2(marginOf(i.data, nums(i.margin)));
}
const series = (name: string): { x: number[]; frequency: number; start: number[] } => {
  const t = dataset(name, "ts");
  return { x: nums(t.x), frequency: t.frequency, start: nums(t.start) };
};
/** The matrix (rows) of some numeric columns */
const matrixOf = (name: string, cols: unknown): number[][] => {
  const cs = strs(cols).map((c) => numCol(name, c));
  return cs[0]!.map((_, r) => cs.map((c) => c[r]!));
};
/** Columns scaled to mean 0 and standard deviation 1 (R's scale()) */
function scaled(m: number[][]): number[][] {
  const p = m[0]!.length;
  const n = m.length;
  const mu = Array.from({ length: p }, (_, j) => m.reduce((s, r) => s + r[j]!, 0) / n);
  const sd = Array.from({ length: p }, (_, j) => Math.sqrt(m.reduce((s, r) => s + (r[j]! - mu[j]!) ** 2, 0) / (n - 1)));
  return m.map((r) => r.map((v, j) => (v - mu[j]!) / sd[j]!));
}
/** Columns signed so that the entry of largest modulus is positive, column-major (as the experiment's signfix) */
function signfix(m: number[][]): number[] {
  const p = m[0]?.length ?? 0;
  const out: number[] = [];
  for (let j = 0; j < p; j++) {
    const col = m.map((r) => r[j]!);
    let k = 0;
    col.forEach((v, i) => { if (Math.abs(v) > Math.abs(col[k]!)) k = i; });
    out.push(...col.map((v) => (col[k]! < 0 ? -v : v)));
  }
  return out;
}
const colMajor = (m: number[][]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));
const finite = (v: number[]): number[] => v.filter((x) => !Number.isNaN(x));

// ---- the result fields as the experiment records them ----
/** An htest */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ht = (t: any): Fields => ({
  statistic: t.statistic ?? [],
  p: t.pValue,
  parameter: t.parameter,
  conf: t.confInt,
  estimate: t.estimate,
  warnings: t.warnings ?? [],
});
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const pw = (t: any): Fields => ({ p: t.pValue, warnings: t.warnings ?? [] });
function anovaTable(a: { colNames: string[]; rowNames: string[]; table: number[][] }, prefix = ""): Fields {
  const r: Fields = { [`${prefix}rows`]: a.rowNames };
  a.colNames.forEach((c, j) => { r[`${prefix}${c}`] = a.table.map((row) => row[j]!); });
  return r;
}

// ---- the fits ----
const fitLm = (i: Input, formula = i.formula as string): LmFormulaResult => lm(formula, frame(i.data), factorOptions(i.data, formula));
function lmSum(f: LmFormulaResult): Fields {
  const r: Fields = {
    coef: f.coefficients, est: f.coefTable.estimate, se: f.coefTable.stdError, t: f.coefTable.tValue, p: f.coefTable.pValue,
    sigma: f.sigma, r2: f.rSquared, adjr2: f.adjRSquared, df: f.dfResidual, rank: f.rank, names: f.coefNames, warnings: f.warnings,
  };
  if (f.fStatistic !== undefined) {
    r.f = [f.fStatistic.value, f.fStatistic.numdf, f.fStatistic.dendf];
    r.fp = f.fPValue;
  }
  return r;
}
const fitGlm = (i: Input, o: Opts): GlmFormulaResult => {
  const family: GlmFamilySpec = { family: o.family };
  if (o.link !== undefined) family.link = o.link;
  const d = frame(i.data);
  const opts: Opts = { family, ...factorOptions(i.data, i.formula) };
  if (i.weights !== null && i.weights !== undefined) opts.weights = i.weights;
  if (i.offset === "log(Holders)") opts.offset = (d.Holders as number[]).map(Math.log);
  return glm(i.formula, d, opts);
};
function glmSum(f: GlmFormulaResult): Fields {
  const s = glmSummary(f);
  return {
    coef: f.coefficients, se: s.stdError, stat: s.statistic, p: s.pValue, dispersion: s.dispersion, deviance: f.deviance,
    null: f.nullDeviance, aic: f.aic, df: f.dfResidual, dfnull: f.dfNull, iter: f.iter, converged: f.converged,
    names: f.coefNames, warnings: [...new Set([...f.warnings, ...s.warnings])],
  };
}
/** The two samples of a two-sample case (the first level is x), missing values left out as R's formula method does */
function twoSamples(i: Input): [number[], number[]] {
  const [yName, gName] = (i.formula as string).split(" ~ ") as [string, string];
  const y = numCol(i.data, yName);
  const cols = columnsOf(i.data);
  const g = cols[gName];
  let key: (string | null)[];
  if (isFactor(g)) key = labelsOf(g);
  else key = nums(g).map((v) => (Number.isNaN(v) ? null : String(v)));
  const keep = i.subset === undefined || i.subset === null ? null : strs(i.subset);
  const levels = keep ?? (isFactor(g) ? strs(g.levels) : [...new Set(key.filter((k): k is string => k !== null))].sort((a, b) => Number(a) - Number(b)));
  const present = levels.filter((l) => key.includes(l));
  const pick = (l: string): number[] => finite(y.filter((_, r) => key[r] === l));
  return [pick(present[0]!), pick(present[1]!)];
}
/** k samples in R's order of the groups, missing values left out */
function kSamples(i: Input): number[][] {
  const y = numCol(i.data, i.y);
  const g = groupCol(i.data, i.g);
  const labels = [...new Set(g.filter((v, r) => !Number.isNaN(v) && !Number.isNaN(y[r]!)))].sort((a, b) => a - b);
  return labels.map((l) => y.filter((v, r) => g[r] === l && !Number.isNaN(v)));
}
const kxg = (i: Input): [number[], number[]] => [numCol(i.data, i.y), groupCol(i.data, i.g)];

/** The time series of a case (log or log10 where the experiment took it) */
function tsOf(i: Input): { x: number[]; frequency: number; start: number[] } {
  const s = series(i.data);
  if (i.log === true) return { ...s, x: s.x.map(Math.log) };
  if (i.log10 === true) return { ...s, x: s.x.map(Math.log10) };
  return s;
}

/** Surv(time, status) ~ g (status == 2 as 0/1) */
function survParts(i: Input): { time: number[]; status: number[]; g: number[] } {
  const m = /^Surv\((\w+), (\w+)( == 2)?\) ~ (\S+)$/.exec(i.formula as string);
  if (m === null) throw new Error(`survdiff: ${i.formula}`);
  const status = numCol(i.data, m[2]!);
  // (Surv's coding: with ` == 2`, or a status of 1 and 2 (censored, event), the event is 2)
  const twos = m[3] !== undefined || status.some((v) => v === 2);
  return { time: numCol(i.data, m[1]!), status: twos ? status.map((v) => (Number.isNaN(v) ? NaN : v === 2 ? 1 : 0)) : status, g: groupCol(i.data, m[4]!) };
}

function rmaData(i: Input): { yi: number[]; vi: number[] } {
  const d = i.data as string;
  if (d === "hackshaw" || d === "raudenbush") return { yi: numCol(d, "yi"), vi: numCol(d, "vi") };
  const measure = ({ normand: "SMD", molloy: "ZCOR", pritz: "PLO", colditz: "RR" } as const)[d as "normand"];
  const e = escalc(measure, escalcArgs(d));
  return { yi: e.yi, vi: e.vi };
}
function escalcArgs(d: string): Opts {
  const c = (k: string): number[] => numCol(d, k);
  switch (d) {
    case "normand": return { n1i: c("n1i"), m1i: c("m1i"), sd1i: c("sd1i"), n2i: c("n2i"), m2i: c("m2i"), sd2i: c("sd2i") };
    case "molloy": return { ri: c("ri"), ni: c("ni") };
    case "pritz": return { xi: c("xi"), ni: c("ni") };
    default: return { ai: c("tpos"), bi: c("tneg"), ci: c("cpos"), di: c("cneg") };
  }
}

// The conditional MLE and the limits of the odds ratio (fisher.test, 2 x 2, and mantelhaen.test(exact = TRUE)): R's
// uniroot stops within its absolute tolerance eps^0.25 on psi in [0, 1] or on 1/psi (D0061); compared on that scale,
// psi below 1 and 2 - 1/psi above, within 2.5e-4 absolute (as test/fuzz135-htest.test.ts)
const onUnirootScale = (v: number): number => (v <= 1 ? v : 2 - 1 / v);
const UNIROOT = { conf: onUnirootScale, estimate: onUnirootScale };
const UNIROOT_TOL = { fieldTol: { conf: 2.5e-4, estimate: 2.5e-4 } };

/** The density's values at every 16th point of its grid (as the experiment records them) */
const every16 = (v: number[]): number[] => v.filter((_, k) => k % 16 === 0);
const PROBS = [0, 0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99, 1];

// ---- the calls ----
// (each case computed once: the known differences below compare a differing case's fit again (jsNum), onceEach)
export const CALLS: Record<string, FuzzCall> = onceEach({
  lm: { call: (i) => lmSum(fitLm(i)) },
  "anova.lm": {
    call: (i) => {
      const f = fitLm(i);
      const a = anova(f);
      return { ...anovaTable(a), warnings: a.warnings.filter((w) => !f.warnings.includes(w)) };
    },
  },
  "influence.lm": {
    call: (i) => {
      const f = fitLm(i);
      return {
        hat: lmHatvalues(f), rstandard: lmRstandard(f), rstudent: lmRstudent(f), cooks: lmCooksDistance(f), dffits: lmDffits(f),
        covratio: lmCovratio(f), dfbetas: colMajor(lmDfbetas(f)), warnings: [],
      };
    },
  },
  "confint.lm": { call: (i, o) => ({ ...confint(fitLm(i), o.level === undefined ? {} : { level: o.level as number }), warnings: [] }) },
  "anova.lm2": {
    call: (i) => {
      const f1 = fitLm(i);
      // the smaller model on the rows of the larger one
      const d = frame(i.data);
      const used = new Set(f1.rows);
      const sub: DataFrame = {};
      for (const [k, v] of Object.entries(d)) sub[k] = (v as unknown[]).map((x, r) => (used.has(r) ? x : null)) as never;
      const f0 = lm(i.small as string, sub, factorOptions(i.data, i.small as string));
      const a = anova(f0, f1);
      return { ...anovaTable(a), warnings: a.warnings.filter((w) => !f1.warnings.includes(w) && !f0.warnings.includes(w)) };
    },
  },
  glm: { call: (i, o) => glmSum(fitGlm(i, o)) },
  "anova.glm": {
    call: (i, o: Opts) => {
      const a = glmAnova(fitGlm(i, o), { test: o.test });
      return { ...anovaTable(a), warnings: a.warnings };
    },
  },
  "influence.glm": {
    call: (i, o) => {
      const f = fitGlm(i, o);
      return { hat: glmHatvalues(f), rstandard: glmRstandard(f), rstudent: glmRstudent(f), cooks: glmCooksDistance(f), warnings: [] };
    },
  },
  "residuals.glm": { call: (i, o: Opts) => ({ res: glmResiduals(fitGlm(i, o), o.type), warnings: [] }) },
  aov: {
    call: (i) => {
      const f = aov(i.formula, frame(i.data), factorOptions(i.data, i.formula));
      const s = aovSummary(f) as unknown as { strata?: { stratum: string; colNames: string[]; rowNames: string[]; table: number[][] }[]; warnings: string[] };
      if (s.strata === undefined) return { ...anovaTable(s as never), warnings: s.warnings };
      const r: Fields = { strata: s.strata.map((x) => x.stratum), warnings: s.warnings };
      s.strata.forEach((x, k) => Object.assign(r, anovaTable(x, `${k + 1}.`)));
      return r;
    },
  },
  "kruskal.test": { call: (i) => ht(kruskalTest(...kxg(i))) },
  "bartlett.test": { call: (i) => ht(bartlettTest(kSamples(i))) },
  "fligner.test": { call: (i) => ht(flignerTest(...kxg(i))) },
  "oneway.test": { call: (i, o) => ht(onewayTest(...kxg(i), o)) },
  TukeyHSD: {
    call: (i, o) => {
      const t = TukeyHSD(kSamples(i), o.confLevel === undefined ? {} : { confLevel: o.confLevel as number });
      return { diff: t.diff, lwr: t.lwr, upr: t.upr, padj: t.pAdj, warnings: [] };
    },
    // D0120: R's qtukey (the limits of conf.level 0.99 1.1e-6 relative from rStats.js's, chickwts and esoph)
    options: (c) => (c.opts["conf.level"] === 0.99 ? { fieldTol: { lwr: 5e-6, upr: 5e-6 } } : {}),
  },
  "pairwise.t.test": { call: (i, o) => pw(pairwiseTTest(...kxg(i), o)) },
  "pairwise.wilcox.test": { call: (i, o) => pw(pairwiseWilcoxTest(...kxg(i), o)) },
  "friedman.test": { call: (i) => ht(friedmanTest(i.formula, frame(i.data))) },
  "t.test": { call: (i, o) => ht(tTest(...twoSamples(i), o)) },
  "wilcox.test": { call: (i, o) => ht(wilcoxTest(...twoSamples(i), o)) },
  "var.test": { call: (i, o) => ht(varTest(...twoSamples(i), o)) },
  "ks.test": { call: (i, o) => ht(ksTest(...twoSamples(i), o)) },
  "ansari.test": { call: (i, o) => ht(ansariTest(...twoSamples(i), o)) },
  cor: { call: (i, o) => ({ r: (cor(matrixOf(i.data, i.cols) as never, o as never) as unknown as number[][]).flat(), warnings: [] }) },
  "cor.test": { call: (i, o) => ht(corTest(numCol(i.data, i.x), numCol(i.data, i.y), o)) },
  quantile: { call: (i, o) => ({ q: quantile(numCol(i.data, i.x), PROBS, o), warnings: [] }) },
  fivenum: { call: (i) => ({ v: fivenum(numCol(i.data, i.x)), warnings: [] }) },
  mad: { call: (i, o) => ({ v: mad(numCol(i.data, i.x), o), warnings: [] }) },
  IQR: { call: (i, o) => ({ v: IQR(numCol(i.data, i.x), o), warnings: [] }) },
  "shapiro.test": { call: (i) => ht(shapiroTest(numCol(i.data, i.x))) },
  "ks.test.pnorm": {
    call: (i, o) => {
      const { mean, sd } = o as { mean: number; sd: number };
      return ht(ksTest(finite(numCol(i.data, i.x)), (q: number) => pnorm(q, { mean, sd })));
    },
    // D1002: the asymptotic p-value (R's default with ties or n >= 100) just below z = 1, R off Kolmogorov's limit
    // (airquality's Ozone 1.2e-5, rivers 4.8e-5 absolute); compared within 5e-5 absolute there
    options: (c) => {
      const x = finite(numCol(c.input.data, c.input.x));
      return x.length >= 100 || new Set(x).size < x.length ? { fieldTol: { p: 5e-5 } } : {};
    },
  },
  hist: {
    call: (i, o) => {
      const h = hist(numCol(i.data, i.x), o);
      return { breaks: h.breaks, counts: h.counts, density: h.density, mids: h.mids, warnings: [] };
    },
  },
  density: {
    call: (i, o) => {
      const d = density(numCol(i.data, i.x), o);
      return { bw: d.bw, x: every16(d.x), y: every16(d.y), warnings: d.warnings };
    },
  },
  "boxplot.stats": {
    call: (i) => {
      const b = boxplotStats(numCol(i.data, i.x));
      return { stats: b.stats, n: b.n, conf: b.conf, out: b.out, warnings: [] };
    },
  },
  "chisq.test": {
    call: (i, o) => {
      const t = chisqTest(table2(i), o);
      return { ...ht(t), expected: (t.expected as number[][]).flat() };
    },
  },
  "fisher.test": { call: (i, o) => ht(fisherTest(table2(i), o)), map: UNIROOT, options: UNIROOT_TOL },
  "mcnemar.test": { call: (i, o) => ht(mcnemarTest(table2(i), o)) },
  "mantelhaen.test": {
    call: (i, o) => {
      const t = marginOf(i.data, nums(i.perm));
      const [a, b, k] = t.dim as [number, number, number];
      const strata = Array.from({ length: k }, (_, s) => matrix2({ counts: t.counts, dim: [a, b] }, s * a * b));
      return ht(mantelhaenTest(strata, o));
    },
    map: UNIROOT,
    options: UNIROOT_TOL,
  },
  loglin: {
    call: (i, o) => {
      const margin = (i.margin as unknown[]).map((m) => nums(m));
      // (R's fit = TRUE only asks for the fitted table, which rStats.js always returns)
      const { fit: _fit, ...rest } = o;
      void _fit;
      const l = loglin(tableOf(i.data), margin, rest);
      return { lrt: l.lrt, pearson: l.pearson, df: l.df, fit: l.fit, warnings: l.warnings };
    },
  },
  princomp: {
    call: (i, o) => {
      const p = princomp(matrixOf(i.data, i.cols), o);
      return { sdev: p.sdev, loadings: signfix(p.loadings), center: p.center, scale: p.scale, warnings: p.warnings };
    },
  },
  prcomp: {
    call: (i, o) => {
      const p = prcomp(matrixOf(i.data, i.cols), o);
      return { sdev: p.sdev, rotation: signfix(p.rotation), warnings: [] };
    },
  },
  hclust: {
    call: (i, o) => {
      const d = i.data === "eurodist"
        ? { values: nums(dataset("eurodist", "dist").values), size: dataset("eurodist", "dist").size, labels: null }
        : dist(scaled(matrixOf(i.data, i.cols)));
      const h = hclust(d as never, o);
      return { merge: h.merge.flat(), height: h.height, order: h.order, warnings: h.warnings };
    },
  },
  cmdscale: {
    call: (i, o) => {
      const d = i.data === "eurodist"
        ? { values: nums(dataset("eurodist", "dist").values), size: dataset("eurodist", "dist").size, labels: null }
        : dist(scaled(matrixOf(i.data, i.cols)));
      const c = cmdscale(d as never, o);
      return { points: signfix(c.points.values), eig: c.eig, GOF: c.GOF, ac: c.ac, warnings: c.warnings };
    },
  },
  factanal: {
    call: (i, o) => {
      const { factors, ...rest } = o;
      let f;
      if (i.data === "ability.cov") {
        const c = dataset("ability.cov", "cov");
        f = factanal(null, factors as number, { ...rest, covmat: rows(c.cov, c.p), nObs: c.n });
      } else f = factanal(matrixOf(i.data, i.cols), factors as number, rest);
      return { uniquenesses: f.uniquenesses, loadings: signfix(f.loadings), statistic: f.STATISTIC, dof: f.dof, p: f.PVAL, warnings: f.warnings };
    },
  },
  nls: {
    call: (i, o) => {
      let d = frame(i.data);
      if (i.state !== null && i.state !== undefined) {
        const keep = (d.state as string[]).map((s) => s === i.state);
        const sub: DataFrame = {};
        for (const [k, v] of Object.entries(d)) sub[k] = (v as unknown[]).filter((_, r) => keep[r]) as never;
        d = sub;
      }
      const f = nls(i.formula, d, o.start === undefined ? {} : { start: o.start as Record<string, number> });
      const s = nlsSummary(f);
      return {
        coef: f.parameterNames.map((p) => f.coefficients[p]!), se: s.coefficients.values.map((r) => r[1]!),
        t: s.coefficients.values.map((r) => r[2]!), sigma: s.sigma, df: s.df, deviance: f.deviance, warnings: f.warnings,
      };
    },
  },
  "smooth.spline": {
    call: (i, o) => {
      const [x, y] = xyOf(i);
      const f = smoothSpline(x, y, o);
      return { x: f.x, y: f.y, df: f.df, lambda: f.lambda, "cv.crit": f.cvCrit, "pen.crit": f.penCrit, warnings: f.warnings };
    },
  },
  loess: {
    call: (i, o) => {
      const [x, y] = xyOf(i);
      const f = loess(x, y, o);
      return {
        fitted: f.fitted, s: f.s, enp: f.enp, "one.delta": f.oneDelta, "two.delta": f.twoDelta, "trace.hat": f.traceHat, warnings: f.warnings,
      };
    },
    // D0902: rStats.js's statistics are the exact ones; R's default approximates one.delta and two.delta, and s and enp
    // follow from them (probe 1: R's statistics = "exact" gives rStats.js's to 1e-12, s of the symmetric family apart,
    // D0905); the fitted values and trace.hat are compared
    options: { skip: ["s", "enp", "one.delta", "two.delta"] },
  },
  lowess: { call: (i, o) => { const l = lowess(...xyOf(i), o); return { x: l.x, y: l.y, warnings: [] }; } },
  supsmu: { call: (i, o) => { const l = supsmu(...xyOf(i), o); return { x: l.x, y: l.y, warnings: [] }; } },
  arima: {
    call: (i, o) => {
      const opts: Opts = { order: o.order };
      if (o.method !== undefined) opts.method = o.method;
      if (o.includeMean !== undefined) opts.includeMean = o.includeMean;
      let x: number[];
      let frequency: number;
      if (i.data === "Seatbelts") {
        x = numCol("Seatbelts", "drivers").map(Math.log10);
        frequency = 12;
        opts.xreg = [numCol("Seatbelts", "law")];
      } else {
        const s = tsOf(i);
        x = s.x;
        frequency = s.frequency;
        if (i.xreg === "time") opts.xreg = [x.map((_, k) => s.start[0]! + k / frequency - 1920)];
      }
      if (o.seasonal !== undefined) opts.seasonal = { order: o.seasonal };
      const f = arima(x, { ...opts, frequency });
      return { coef: f.coef, sigma2: f.sigma2, loglik: f.loglik, aic: f.aic, var: f.varCoef.flat(), residuals: f.residuals, warnings: f.warnings };
    },
  },
  ar: {
    call: (i, o) => {
      const f = ar(tsOf(i).x, o);
      return { order: f.order, ar: f.ar, "var.pred": f.varPred, "x.mean": f.xMean, aic: f.aic, warnings: f.warnings };
    },
  },
  // (R's na.action = NULL is the default: not given, since 1.44.3 a null option is R's NA and an error)
  acf: { call: (i, o) => ({ acf: acf(tsOf(i).x, (o.naAction === null ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== "naAction")) : o) as never).acf, warnings: [] }) },
  StructTS: {
    call: (i, o) => {
      const s = tsOf(i);
      const f = structTS(s.x, { ...o, frequency: s.frequency });
      return { coef: Object.values(f.coef), loglik: f.loglik, warnings: f.warnings };
    },
  },
  HoltWinters: {
    call: (i, o) => {
      const s = tsOf(i);
      const f = holtWinters(s.x, { ...o, frequency: s.frequency });
      return { alpha: f.alpha, beta: f.beta, gamma: f.gamma, coefficients: f.coefficients, SSE: f.SSE, warnings: f.warnings };
    },
  },
  stl: {
    call: (i, o) => {
      const s = tsOf(i);
      const f = stl(s.x, { ...o, frequency: s.frequency } as never);
      return { seasonal: f.seasonal, trend: f.trend, remainder: f.remainder, warnings: f.warnings };
    },
  },
  decompose: {
    call: (i, o) => {
      const s = tsOf(i);
      const f = decompose(s.x, { ...o, frequency: s.frequency } as never);
      return { seasonal: f.seasonal, trend: f.trend, random: f.random, figure: f.figure, warnings: f.warnings };
    },
  },
  coxph: {
    call: (i, o) => {
      const f = coxph(i.formula, frame(i.data, true), o);
      const t3 = (t: { statistic: number; df: number; pValue: number }): number[] => [t.statistic, t.df, t.pValue];
      const out: Fields = {
        coef: f.coefficients, loglik: f.loglik, n: f.n, nevent: f.nevent, se: f.se, z: f.z, p: f.p, logtest: t3(f.logtest),
        sctest: t3(f.sctest),
        // (R's summary rounds the Wald statistic to 2 decimals)
        waldtest: [Math.round(f.waldtest.statistic * 100) / 100, f.waldtest.df, f.waldtest.pValue], warnings: f.warnings,
      };
      if (f.robustSe !== undefined) out["robust.se"] = f.robustSe;
      return out;
    },
  },
  survdiff: {
    call: (i, o) => {
      const s = survParts(i);
      const f = survdiff(s.time, s.status, s.g.map((v) => (Number.isNaN(v) ? null : v)), o);
      return { n: f.n, obs: f.obs, exp: f.exp, chisq: f.chisq, pvalue: f.pvalue, warnings: f.warnings };
    },
  },
  survfit: {
    call: (i, o) => {
      const f = survfit(i.formula as string, frame(i.data, true), o);
      // summary() shows the times with events
      const ev = f.nEvent.map((e) => e > 0);
      const at = <T>(v: T[]): T[] => v.filter((_, k) => ev[k]);
      return {
        time: at(f.time), "n.risk": at(f.nRisk), "n.event": at(f.nEvent), surv: at(f.surv), "std.err": at(f.stdErr), lower: at(f.lower),
        upper: at(f.upper), median: f.median.map((r) => r[0]), lcl: f.median.map((r) => r[1]), ucl: f.median.map((r) => r[2]), warnings: f.warnings,
      };
    },
  },
  survreg: {
    call: (i, o) => {
      const f = survreg(i.formula, frame(i.data, true), o);
      return { coef: f.coefficients, scale: f.scale, loglik: f.loglik, se: f.se, p: f.p, warnings: f.warnings };
    },
  },
  escalc: {
    call: (i, o: Opts) => {
      const e = escalc(o.measure, escalcArgs(i.data));
      return { yi: e.yi, vi: e.vi, warnings: e.warnings };
    },
  },
  rma: {
    call: (i, o) => {
      const { yi, vi } = rmaData(i);
      const opts: Opts = { ...o };
      if (i.mods !== undefined) opts.mods = numCol(i.data, i.mods);
      const f = rma(yi, vi, opts);
      return {
        tau2: f.tau2, "se.tau2": f["se.tau2"], QE: f.QE, QEp: f.QEp, I2: f.I2, H2: f.H2, beta: f.beta.rows.map((r) => r[0]!), se: f.se,
        zval: f.zval, pval: f.pval, "ci.lb": f["ci.lb"], "ci.ub": f["ci.ub"], QM: f.QM, QMp: f.QMp, warnings: f.warnings,
      };
    },
  },
  lmer: {
    call: (i, o) => {
      const f = lmer(i.formula, frame(i.data), { REML: o.REML as boolean, ...factorOptions(i.data, i.formula) } as never);
      return {
        fixef: f.fixef, se: f.coefTable.stdError, theta: f.theta, sigma: f.sigma, logLik: f.logLik, deviance: f.REML ? f.REMLcrit : f.deviance,
        warnings: f.warnings,
      };
    },
  },
  glmer: {
    call: (i, o) => {
      const d = frame(i.data);
      const formula = (i.formula as string).replace(" + offset(log(Holders))", "");
      const opts: Opts = { family: o.family, nAGQ: o.nAGQ, ...factorOptions(i.data, formula) };
      if (formula !== i.formula) opts.offset = (d.Holders as number[]).map(Math.log);
      const f = glmer(formula, d, opts);
      return { fixef: f.fixef, se: f.coefTable.stdError, theta: f.theta, logLik: f.logLik, warnings: f.warnings };
    },
  },
});
/** The x and y of a smoother's case, the rows with a missing value left out */
function xyOf(i: Input): [number[], number[]] {
  const x = numCol(i.data, i.x);
  const y = numCol(i.data, i.y);
  const ok = x.map((v, k) => !Number.isNaN(v) && !Number.isNaN(y[k]!));
  return [x.filter((_, k) => ok[k]), y.filter((_, k) => ok[k])];
}

// ---- the known differences ----
// The conditions look at the case and at rStats.js's own fit of it (experiments/check135-realdata-log.md).
const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const rNum = (c: FuzzCase, field: string): number => nums(rValue(c)[field])[0]!;
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
/** rStats.js's value of a field of the case (NaN when it throws) */
const jsNum = (c: FuzzCase, field: string): number => {
  try {
    return nums(CALLS[c.fn]!.call(c.input, camelOptions(c.opts))[field])[0]!;
  } catch {
    return NaN;
  }
};
/** Whether the x of a smoother's case has tied values */
const tiedX = (c: FuzzCase): boolean => { const x = xyOf(c.input)[0]; return new Set(x).size < x.length; };
const hasNA = (c: FuzzCase): boolean => strs(c.input.cols).some((k) => numCol(c.input.data, k).some(Number.isNaN));

export const KNOWN: KnownFuzz[] = [
  { fn: "fligner.test", when: (c) => { const [x, g] = kxg(c.input as Input); return flignerSplitTies(groupsOf(x, g), nums((c.r.value as { statistic?: unknown } | undefined)?.statistic)[0]!, flignerTest(x, g).statistic); }, reason: FLIGNER_TIES },
  // models
  { fn: "glm", when: (c) => c.input.data === "Titanic.df" && c.opts.family === "poisson", reason: "D0104: the log-linear model of Titanic with empty cells (no crew children): a fitted count goes to 0, rStats.js's own warning that the linear predictor was still changing (R none; the fit agrees)" },
  { fn: "anova.glm", when: (c) => c.input.data === "Titanic.df" && c.opts.family === "poisson", reason: "D0104: the same fit (the warning of the last refit)" },
  { fn: "anova.glm", when: rError(/inner loop 1; cannot correct step size/), reason: "D0471: the inverse Gaussian refit of Ozone ~ Wind (airquality): R cannot correct a step to an invalid mean and fails, rStats.js halves the step and gives the table" },
  // tests and descriptive statistics
  { fn: "cor", when: (c) => c.opts.use === "everything" && hasNA(c), reason: "D0397: cor of a matrix with use = \"everything\": NaN on the diagonal of a column with a missing value, R 1" },
  { fn: "density", when: (c) => ["ucv", "bcv", "SJ", "SJ-dpi"].includes(c.opts.bw), reason: "D0818: the bandwidth rules ucv, bcv and SJ are not offered (an error)" },
  // smoothing
  { fn: "loess", when: (c) => c.opts.degree === 0, reason: "D1039 (D0902): loess with degree 0: R warns \"Chernobyl! trL<k 1.6954\" from its approximate statistics (the number is its approximate enp), and with statistics = \"exact\" \"degree must be at least 1 for vertex influence matrix\" (probe 1); rStats.js gives no warning, its statistics equal R's exact ones to 1e-12" },
  // CI's Node 22 (1.34.1): the GCV criterion of quakes' mag on depth is flat at its minimum (6e-13 relative between lambda
  // 0.12237 and 0.12257); Node 22's Math functions differ from Node 24's in the last bits and its search stops at the
  // other end, fits 4e-6 apart (Node 24 agrees with R: lambda 1.3e-7, fits 5e-10)
  { fn: "smooth.spline", when: (c) => c.input.data === "quakes" && c.input.x === "depth" && Object.keys(c.opts).length === 0, optional: true, reason: "Node 22 only: quakes' mag on depth, a flat GCV criterion (6e-13 over the lambdas where Node 22 and Node 24 stop); not a difference from R" },
  { fn: "smooth.spline", when: (c) => c.input.data === "cars" && c.opts.cv === true, reason: "D1038 (unresolved): cars (tied speeds) with cv = TRUE: the cross-validation criterion is flat over spar (probe 2: 246.40533 at R's spar 1.478, 246.40528 at rStats.js's 1.449, 246.39695 at 1.2), R and rStats.js stop at different points (lambda 12219 and 7606, fits 2e-5 apart); and R's warning \"cross-validation with non-unique 'x' values seems doubtful\" is missing" },
  { fn: "supsmu", when: (c) => c.opts.span === undefined && tiedX(c), reason: "D0909: tied x with the default span \"cv\" (also with bass): R's cross-validated residuals of the tweeter differ there, their rule not found" },
  // time series
  { fn: "arima", when: (c) => jsNum(c, "loglik") >= rNum(c, "loglik") - 1e-9, reason: "D1034: R's optim (BFGS, reltol 1e-8) stops short of the maximum likelihood: the coefficients up to 1e-4 relative off (co2 5e-4), R's own fit with reltol 1e-14 within 2e-6 of rStats.js's (probe 1); LakeHuron (1, 1, 1): R's loglik -107.569 (-107.469 with reltol 1e-14), rStats.js's -107.400 (ar 0.498 and ma -0.310 against R's 0.826 and -0.679)" },
  { fn: "ar", when: (c) => c.opts.method === "mle", reason: "D1035: ar(method = \"mle\"): R's optimiser stops short of the maximum (the coefficients up to 3.5e-4 relative from arima's ML fit of the same order with reltol 1e-14; rStats.js's within 1.4e-6; probe 1), so the AIC column differs (WWWusage order 8: R 93.5, rStats.js 2.28) and the warnings of the orders whose optimisation ran out (code 1) are not the same" },
  { fn: "StructTS", when: (c) => jsNum(c, "loglik") >= rNum(c, "loglik") - 1e-9, reason: "D0930: R's L-BFGS-B stops at its relative tolerance (Nile, level: the variances 1.6e-5 relative off, more than the 1e-6 of D0930; with factr 10 R's equal rStats.js's to 3e-9, probe 1)" },
  { fn: "HoltWinters", when: (c) => jsNum(c, "SSE") <= rNum(c, "SSE") * (1 + 1e-12), reason: "D1036: R's L-BFGS-B (factr 1e7) stops short of the minimum SSE: alpha, beta and gamma up to 1e-5 relative off (USAccDeaths, JohnsonJohnson multiplicative); with factr 10 R's SSE is rStats.js's (USAccDeaths, 2e-12), or still above it (JohnsonJohnson: 14.3531785277 against 14.3531784803; probe 1)" },
  { fn: "stl", when: (c) => c.opts.robust === true, reason: "D0800: stl's robustness weights (R's order statistic for 6 median |R| is wrong for some even lengths)" },
  // nonlinear least squares
  { fn: "nls", when: (c) => c.r.error !== undefined && /minFactor/.test(String(c.r.error)) && c.input.data === "ChickWeight1" && /SSgompertz/.test(String(c.input.formula)), reason: "D1282 (D0532's kind): R's Gauss-Newton stops (\"step factor ... reduced below 'minFactor'\") on the Gompertz curve of a chick whose growth shows no asymptote (Asym 586507 with standard error 3.6e6); rStats.js's second start (1.49.2) reaches the least squares solution" },
  { fn: "nls", when: (c) => jsNum(c, "deviance") <= rNum(c, "deviance") * (1 + 1e-12), reason: "D1037: nls stops at R's relative-offset criterion (tol 1e-5): the estimates up to 1e-5 relative from the least squares solution; with tol 1e-8 R's equal rStats.js's to 1e-8 (probe 2: Puromycin, DNase, Orange, Loblolly, ChickWeight, cars), rStats.js's deviance the smaller" },
  // survival
  // meta-analysis
  { fn: "rma", when: (c) => ["PM", "EB"].includes(c.opts.method), reason: "D0666 and D0667: PM's tau2 is R's uniroot stopped at eps^0.25 (probe 1, hackshaw: with control tol 1e-12 R's tau2 is rStats.js's, 0.0128767168045488), EB's Fisher scoring stops at 1e-5; and se.tau2 of EB and PM (rStats.js's delta method, R's formula unknown)" },
  // mixed models
  { fn: "lmer", when: (c) => jsNum(c, "deviance") <= rNum(c, "deviance") + 1e-9, reason: "D0542: lmer's exact optimum (Penicillin, Pastes: theta 3e-5 relative from lme4's, the criterion as low or lower)" },
  { fn: "glmer", when: (c) => c.opts.nAGQ === 1 && jsNum(c, "logLik") >= rNum(c, "logLik") - 1e-9, reason: "D0555: glmer's exact optimum and Hessian (grouseticks, esoph, Insurance: the fixed effects 1e-5 and the standard errors 2e-4 relative from lme4's, rStats.js's log-likelihood the higher)" },
  { fn: "glmer", when: (c) => c.opts.nAGQ > 1, reason: "D0557 and D0555: with nAGQ 5 rStats.js's logLik is the true log-likelihood (esoph: -120.02, lme4 -62.49), and the optimum is the exact one" },
];

// ---- the parts: the comparison split over test files (1.35.1 P3q; FuzzPart) ----
// ar(method = "mle") fits arima0 for each order up to order.max (2 to 6 s a case alone, 32 s for the seven); the rest
// of the experiment takes 15 s alone. The seven by their data sets in two parts of 15 to 18 s.
const AR_MLE_A = ["sunspot.year", "nhtemp", "LakeHuron", "lynx"];
const arMle = (c: FuzzCase): boolean => c.opts.method === "mle";
export const PARTS: readonly FuzzPart[] = [
  { name: "main", fns: Object.keys(CALLS), select: (c) => !(c.fn === "ar" && arMle(c)) },
  { name: "ar-mle-a", fns: ["ar"], select: (c) => arMle(c) && AR_MLE_A.includes(c.input.data) },
  { name: "ar-mle-b", fns: ["ar"], select: (c) => arMle(c) && !AR_MLE_A.includes(c.input.data) },
];
/** The part that checks a known difference for staleness: ar's of method "mle" (D1035) in ar-mle-a, the others in main */
export const ownerOf = (k: KnownFuzz): string => (k.fn === "ar" && k.reason.startsWith("D1035") ? "ar-mle-a" : "main");
/** The comparison of one part (checkFuzz's counts) */
export const checkPart = (name: string): Record<string, number> => checkFuzzPart(EXP, CALLS, KNOWN, PARTS, name, ownerOf);
