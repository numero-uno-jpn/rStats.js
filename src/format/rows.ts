// What belongs to one set of rows in the results of rStats.js. The generic walk puts vectors beside one another in one
// table, and names their entries, only where it is known here that they are about the same rows: two vectors of equal
// length are not otherwise related (rma.mv with two coefficients and two variance components, or a canonical
// correlation of two variables with two). A vector that is not listed is shown on a line of its own.
// Written for rStats.js (no ported code).
import { type Obj, NAME_ARRAYS, isStrArray } from "./shape.js";

const set = (words: string): ReadonlySet<string> => new Set(words.split(" "));

/** Vectors with one entry per coefficient (or per comparison, hypothesis or model named by `names`) */
const COEFFICIENT = set(
  "coefficients coef fixef estimate beta se stdError stdErr robustSe standardErrors stdDev bias t0 z zval zValue t tValue tval statistic p pval pValue pvalue pAdj pAdjusted PAdjusted " +
  "lower upper ci.lb ci.ub lwr upr df ddf expCoef means score raoScore gradient mu value mask assign quasiSE quasiVar diff i j critValue reject " +
  "npar AIC BIC logLik deviance Chisq chisq Df dim values frequency cumFrequency percentage cumPercentage");
/** Vectors with one entry per group (level, class or stratum) */
const GROUP = set("apriori prior counts n size mean means sd sds var variance median medians ranges estimate ability se lower upper statistic p pValue values frail obs exp k events");

/** Vectors of a survival curve, by time */
const CURVE = "time nRisk nEvent nCensor surv stdErr stdError lower upper cumhaz stdChaz";

/** For each array of names, the vectors whose entries it names */
const NAMED: Readonly<Record<string, ReadonlySet<string>>> = {
  coefNames: COEFFICIENT,
  fixefNames: COEFFICIENT,
  parameterNames: COEFFICIENT,
  names: COEFFICIENT,
  estimateNames: set("estimate"),
  xNames: COEFFICIENT,
  studlab: set("treat1 treat2 TE seTE lower upper pval w.common w.random tau2 I2 k filled"),
  labels: set("statistics sizes center stdDev medians ranges values"),
  levels: GROUP,
  groups: GROUP,
  medianRows: set("records nMax nStart events rmean seRmean"),
  rowNames: COEFFICIENT,
  values: set("estimate se lower upper statistic p counts"),
  // (a curve's strata name the stratum of each time)
  strata: set(CURVE),
  strataLevels: set("scale"),
};
/** The arrays of names, in the order they are preferred */
const NAMES = [...NAME_ARRAYS, "strataLevels"];
// (kmeans' `names` are its observations: the cluster of each, not the centres' size and withinss)
const OBSERVATION_NAMES = set("cluster");

/**
 * Sets of vectors about the same rows in a result without names for them: the observations, the sorted distinct values,
 * the thresholds of a curve, the terms of a table, the components of variance, ... A vector may be in several (a weight):
 * the set that has the most of the result's vectors of that length is used.
 */
const TOGETHER: readonly ReadonlySet<string>[] = [
  // fits and tests, by observation
  set("fitted fittedValues residuals linearPredictor linearPredictors precision x y data weights priorWeights offset rows usedRows waves adjusted pearsonResiduals workingResiduals responseResiduals robustWeights workingWeights observationWeights yGiven priorGiven status strata lower upper"),
  set("hat sigma wtRes"),
  set("dffit covRatio cookD hat"),
  set("means diffs fitted lowerLimit upperLimit"),
  set("weights ps treat"),
  set("cluster neighbor silWidth"),
  set("yi vi slab weights"),
  set("yi.f vi.f"),
  set("fit seFit lwr upr"),
  // series, by time
  set("x data seasonal trend random remainder fitted residuals weights"),
  set("win deg jump"),
  // curves, by time, threshold or distinct value
  set(CURVE + " est var"),
  set("times cumulativeIncidence survProb auc auc1 auc2 diff tp fp fp1 fp2 ppv npv npv1 npv2 lower upper bandLower bandUpper"),
  set("thresholds sensitivities specificities"),
  set("cutValues tp fp"),
  set("x y w yin lev"),
  set("uftime bfitj"),
  set("ifrac efficacyBoundary futilityBoundary"),
  set("counts density mids"),
  set("lambda a0 df devRatio converged kktResidual cvm cvsd cvup cvlo nzero"),
  set("freq spec cum"),
  // the samples of a control chart
  set("statistics sizes center stdDev pos neg y sigma"),
  // groups, clusters and matches
  set("centers withinss size"),
  set("clusters clusAvgWidths clusSizes"),
  set("lev prior counts"),
  set("indexTreated indexControl weights"),
  set("rows diffUn diffAdj vRatioUn vRatioAdj"),
  // the terms, models or comparisons of a table
  set("terms term rows model test formulas comparisons npar no.par logLik AIC aic BIC LRT Df df sumSq meanSq sumOfSq RSS rss numDF denDF F fValue enp estimate stdError tValue statistic lower upper eliminated deviance deltaDeviance deltaDf residDf residDev residDeviance lrStat pValue p"),
  // coefficients without names (clogit)
  set("coefficients se stdError z zValue p pValue lower upper"),
  set("comparisons Z P PAdjusted zValue pValue pAdjusted"),
  set("statistic pValue pValues"),
  set("pValues adjusted"),
  set("values estimate se lower upper statistic p"),
  set("tableRowNames value se z p score"),
  // meta-analysis: the steps, the components of variance, the parts of a combination
  set("slab k estimate se zval pval ci.lb ci.ub Q Qp I2 H2"),
  set("sigma2 s.nlevels s.names"),
  set("g.names g.nlevels"),
  set("h.names h.nlevels"),
  set("comps Comp.common seComp.common Comp.random seComp.random"),
  set("trts Comb.common seComb.common Comb.random seComb.random"),
  set("e1 n1 e2 n2"),
  // the two limits of three intervals (blandAltman)
  set("meanDiffConfInt lowerLimitConfInt upperLimitConfInt"),
  // correspondence analysis: the dimensions, the row and the column points
  set("sv inertiaE"),
  set("rownames rowmass rowdist rowinertia"),
  set("colnames levelnames colmass coldist colinertia"),
];

/** Vectors of one length that share their rows, with the names of the rows where the result has them */
export interface RowSet {
  keys: string[];
  names?: string[];
}

/** The vectors `keys` of `x`, all of length n, by the rows they belong to; those of no known set are left out */
export function rowSets(x: Obj, keys: readonly string[], n: number): RowSet[] {
  const out: RowSet[] = [];
  let left = [...keys];
  const take = (s: ReadonlySet<string>, names?: string[]): void => {
    const found = left.filter((k) => s.has(k));
    if (found.length === 0) return;
    out.push({ keys: found, ...(names !== undefined && { names }) });
    left = left.filter((k) => !s.has(k));
  };
  for (const k of NAMES) {
    const names = x[k];
    if (Array.isArray(names) && names.length === n && (isStrArray(names) || k === "strataLevels")) take(k === "names" && left.includes("cluster") ? OBSERVATION_NAMES : NAMED[k]!, names.map(String));
  }
  for (;;) {
    let best: ReadonlySet<string> | undefined;
    let most = 1;
    for (const s of TOGETHER) {
      const count = left.filter((k) => s.has(k)).length;
      if (count > most) (best = s), (most = count);
    }
    if (best === undefined) return out;
    take(best);
  }
}

/** Matrices with one row and one column per coefficient (or per level) */
const SQUARE = set("vcov covariance correlation var var2 naiveVar vb inf invinf cov covUnscaled covScaled covmat varCoef hessian");
/** Matrices with one row, or one column, per entry of an array of names */
const MATRIX_ROWS: Readonly<Record<string, ReadonlySet<string>>> = { xNames: set("alpha"), levels: set("values condVar"), labels: set("data"), medianRows: set("median") };
const LEVEL_COLUMNS = set("fittedValues prob");
const COEFFICIENT_COLUMNS = set("coefficients dfbetas res t x xreg X");
const COEFFICIENT_NAMES = set("coefNames fixefNames parameterNames names xNames");

/** The names of the rows or of the columns (n of them) of the matrix `k` of `x`, where the result has them */
export function matrixNames(x: Obj, k: string, n: number, side: "rows" | "columns"): string[] | undefined {
  for (const key of NAME_ARRAYS) {
    const names = x[key];
    if (!isStrArray(names) || names.length !== n) continue;
    if (SQUARE.has(k) || (side === "rows" ? MATRIX_ROWS[key]?.has(k) === true : (key === "levels" ? LEVEL_COLUMNS : COEFFICIENT_NAMES.has(key) ? COEFFICIENT_COLUMNS : undefined)?.has(k) === true)) return names;
  }
  return undefined;
}
