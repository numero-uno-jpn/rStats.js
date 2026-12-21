// 1.43.0 stage 3: writes the specs of the covering arrays of the experiments fuzz1351-na-<part>
// (briefs/check-1.35.1/arrays/fuzz1351-na-<part>.json, read by scripts/fuzz-array.mjs) from the catalogs below
// (briefs/na-143.ja.md section 3). Every function gets the extra factors of where the missing values go (naPlace,
// or naArg: the argument that gets one) and of their kind (naKind: R's NA, "default", or NaN; for group labels and
// data frame columns rStats.js's null, NaN or undefined), and the option naAction where it has one.
//
//   node experiments/na143-arrays.mjs [part ...]      (all parts without an argument)
//
// A catalog entry: [R's case name (fn), the export, the levels of naPlace/naArg after "default", options]
// where options.naAction lists the naAction levels to vary (the factors file's levels).
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const SEED = { elem: 1431001, vec: 1431002, group: 1431003, model: 1431004, newdata: 1431005, ts: 1431006, matrix: 1431007 };
const KIND = ["default", "NaN"];

// ---- the kinds of input and their placements ("default" is the first) ----
export const PLACES = {
  // one numeric vector: one missing value at a random place, first, last, three scattered, all but two, all but one, all
  x: ["default", "first", "last", "three", "keep2", "keep1", "all"],
  // two paired vectors: one in x, one in y, the same row in both, different rows, all of x, all but two pairs
  xy: ["default", "y", "same", "diff", "xall", "keep2"],
  // two independent samples: one in x, one in y, three in each, all of y, all but one of x
  xy2: ["default", "y", "both3", "yall", "keep1"],
};

// ---- the catalogs ----
const ELEM_DPQ = {
  norm: ["mean", "sd"], lnorm: ["meanlog", "sdlog"], unif: ["min", "max"], exp: ["rate"], logis: ["location", "scale"],
  cauchy: ["location", "scale"], weibull: ["shape", "scale"], gamma: ["shape", "rate"], chisq: ["df"], t: ["df"],
  f: ["df1", "df2"], beta: ["shape1", "shape2"], binom: ["size", "prob"], pois: ["lambda"], geom: ["prob"],
  nbinom: ["size", "prob"], hyper: ["m", "n", "k"], signrank: ["n"], wilcox: ["m", "n"], invgamma: ["alpha", "beta"],
  kumar: ["a", "b"], pareto: ["a", "b"], triang: ["a", "b", "c"], laplace: ["mu", "sigma"],
};
function elemCatalog() {
  const out = [];
  for (const [fam, pars] of Object.entries(ELEM_DPQ)) {
    for (const k of ["d", "p", "q"]) out.push([k + fam, k + fam, pars]);
    // the random generators: n (the first argument, "default") and each parameter
    if (!["signrank", "wilcox", "hyper"].includes(fam)) out.push(["r" + fam, "r" + fam, pars]);
  }
  out.push(["ptukey", "ptukey", ["nmeans", "df"]], ["qtukey", "qtukey", ["nmeans", "df"]]);
  out.push(["rsignrank", "rsignrank", ["n"]], ["rwilcox", "rwilcox", ["m", "n"]], ["rhyper", "rhyper", ["m", "n", "k"]]);
  out.push(["dmultinom", "dmultinom", ["prob"]], ["rmultinom", "rmultinom", ["size", "prob"]]);
  out.push(["sample", "sample", ["size"]], ["sample.int", "sampleInt", ["size"]], ["r2dtable", "r2dtable", ["r", "c"]]);
  out.push(["mvrnorm", "mvrnorm", ["mu", "Sigma"]], ["rWishart", "rWishart", ["df", "Sigma"]]);
  out.push(["psmirnov", "psmirnov", ["sizes"]], ["qsmirnov", "qsmirnov", ["sizes"]], ["rsmirnov", "rsmirnov", ["sizes"]]);
  out.push(["pbirthday", "pbirthday", ["classes", "coincident"]], ["qbirthday", "qbirthday", ["classes", "coincident"]]);
  out.push(["pmvnorm", "pmvnorm", ["upper", "sigma"]], ["qmvnorm", "qmvnorm", ["sigma"]]);
  out.push(["pmvt", "pmvt", ["upper", "df", "sigma"]], ["qmvt", "qmvt", ["df", "sigma"]], ["pbvnorm", "pbvnorm", ["upper", "rho"]]);
  for (const f of ["gamma", "lgamma", "factorial", "lfactorial", "digamma", "trigamma"]) out.push([f, f, []]);
  out.push(["psigamma", "psigamma", ["deriv"]], ["beta", "beta", ["b"]], ["lbeta", "lbeta", ["b"]]);
  out.push(["choose", "choose", ["k"]], ["lchoose", "lchoose", ["k"]]);
  for (const f of ["besselI", "besselK", "besselJ", "besselY"]) out.push([f, f, ["nu"]]);
  out.push(["gammainc", "gammainc", ["a"]], ["erfinv", "erfinv", []], ["erfcinv", "erfcinv", []]);
  // the first argument is "default"; the levels are the other arguments
  return out.map(([fn, exp, pars]) => [fn, exp, pars, {}, "naArg"]);
}

// one sample, paired, independent and the two-coordinate starting points of the optimizers
const PAR = ["default", "first", "last", "all"];
function vecCatalog() {
  const x = PLACES.x, xy = PLACES.xy, two = PLACES.xy2;
  const naRm = { opts: ["naRm"], r: { naRm: "na.rm" } };
  const rows = [
    ["sum", "sum", x, naRm], ["prod", "prod", x, naRm], ["mean", "mean", x, naRm], ["var", "variance", x, naRm],
    ["sd", "sd", x, naRm], ["median", "median", x, naRm], ["range", "range", x, naRm], ["cumsum", "cumsum", x],
    ["cumprod", "cumprod", x], ["cummax", "cummax", x], ["cummin", "cummin", x], ["diff", "diff", x],
    ["quantile", "quantile", x, naRm], ["IQR", "IQR", x, naRm], ["fivenum", "fivenum", x], ["mad", "mad", x, naRm],
    ["rank", "rank", x, { opts: ["naLast"], custom: ["naLast"] }], ["tabulate", "tabulate", x],
    ["table", "table", x, { opts: ["useNA"] }], ["unique", "unique", x], ["cut", "cut", x], ["findInterval", "findInterval", x],
    ["na.omit", "naOmit", x], ["hist", "hist", x], ["pretty", "pretty", x], ["ecdf", "ecdf", x], ["density", "density", x, naRm],
    ["bw.nrd0", "bwNrd0", x], ["bw.nrd", "bwNrd", x], ["qqnorm", "qqnorm", x], ["qqline", "qqline", x],
    ["boxplot.stats", "boxplotStats", x], ["Skew", "skewness", x], ["Kurt", "kurtosis", x], ["Gmean", "geometricMean", x, naRm],
    ["CoefVar", "cv", x, naRm], ["MeanAD", "meanAD", x], ["Mode", "modes", x], ["shapiro.test", "shapiroTest", x],
    ["ad.test", "adTest", x], ["cvm.test", "cvmTest", x], ["lillie.test", "lillieTest", x], ["sf.test", "sfTest", x],
    ["pearson.test", "pearsonTest", x], ["grubbs.test", "grubbsTest", x], ["z.test", "zTest", x], ["smooth", "tukeySmooth", x],
    ["smoothEnds", "smoothEnds", x], ["Ckmeans.1d.dp", "ckmeans", x], ["classIntervals", "classIntervals", x],
    ["p.adjust", "pAdjust", x], ["polyroot", "polyroot", x], ["qcc", "qcc", x], ["bs", "bs", x], ["ns", "ns", x],
    ["optim", "optim", PAR], ["nlm", "nlm", PAR], ["nlminb", "nlminb", PAR], ["optimHess", "optimHess", PAR],
    ["grad", "grad", PAR], ["hessian", "hessian", PAR], ["jacobian", "jacobian", PAR],
    ["cov", "cov", xy, { opts: ["use"] }], ["cor", "cor", xy, { opts: ["use"] }], ["weighted.mean", "weightedMean", xy, naRm],
    ["cor.test", "corTest", xy], ["t.test", "tTest", xy, { extra: { form: ["default", "paired", "one"] } }],
    ["wilcox.test", "wilcoxTest", xy, { extra: { form: ["default", "paired", "one"] } }], ["approx", "approx", xy],
    ["spline", "spline", xy], ["splinefun", "splinefun", xy], ["lowess", "lowess", xy], ["ksmooth", "ksmooth", xy],
    ["isoreg", "isoreg", xy], ["smooth.spline", "smoothSpline", xy], ["supsmu", "supsmu", xy], ["line", "line", xy],
    ["loess.smooth", "loessSmooth", xy], ["bland.altman.stats", "blandAltman", xy], ["mcreg", "mcreg", xy],
    ["polyserial", "polyserial", xy], ["barylag", "barylag", xy], ["roc", "roc", xy, naRm], ["prop.test", "propTest", xy],
    ["pairwise.prop.test", "pairwisePropTest", xy], ["prop.trend.test", "propTrendTest", xy],
    ["var.test", "varTest", two], ["ansari.test", "ansariTest", two], ["mood.test", "moodTest", two], ["ks.test", "ksTest", two],
    ["brunner.munzel.test", "brunnerMunzelTest", two], ["cohens_d", "cohensD", two], ["hedges_g", "hedgesG", two],
    ["tost", "tost", two], ["t_TOST", "tTOST", two], ["log_TOST", "logTOST", two], ["wilcox_TOST", "wilcoxTOST", two],
    ["metagen", "metagen", xy], ["metabin", "metabin", xy], ["metacont", "metacont", xy], ["metaprop", "metaprop", xy],
    ["metamean", "metamean", xy], ["metarate", "metarate", xy], ["metacor", "metacor", xy], ["metainc", "metainc", xy],
    ["escalc", "escalc", xy],
  ];
  return rows.map(([fn, exp, levels, o = {}]) => [fn, exp, levels, o]);
}

// k-sample (x, g), block designs and two label vectors; a missing label is null, NaN or undefined in rStats.js
const XG = ["default", "label", "both", "group", "xthree", "onegroup"];
const BLK = ["default", "label", "block", "blockall", "three"];
const LABEL_KINDS = ["default", "NaN", "undefined"];
function groupCatalog() {
  const act = { naAction: ["omit", "fail"] };
  // the formula form only takes naAction
  const formAct = { ...act, extra: { form: ["default", "formula"] }, forbidden: ["omit", "fail"].map((a) => ({ levels: { form: "default", naAction: a }, reason: "naAction is an option of the formula form" })) };
  const rows = [
    ["kruskal.test", "kruskalTest", XG, formAct], ["fligner.test", "flignerTest", XG, formAct], ["oneway.test", "onewayTest", XG, formAct],
    ["bartlett.test", "bartlettTest", XG, act], ["aov", "aov", XG], ["TukeyHSD", "TukeyHSD", XG], ["pairwise.t.test", "pairwiseTTest", XG],
    ["pairwise.wilcox.test", "pairwiseWilcoxTest", XG], ["leveneTest", "leveneTest", XG], ["dunn.test", "dunnTest", XG],
    ["kwAllPairsDunnTest", "kwAllPairsDunnTest", XG], ["kwManyOneDunnTest", "kwManyOneDunnTest", XG], ["dunnettTest", "dunnettTest", XG],
    ["gamesHowellTest", "gamesHowellTest", XG], ["tukeyTest", "tukeyTest", XG], ["manyOneUTest", "manyOneUTest", XG],
    ["kwAllPairsConoverTest", "kwAllPairsConoverTest", XG], ["kwManyOneConoverTest", "kwManyOneConoverTest", XG],
    ["kwAllPairsNemenyiTest", "kwAllPairsNemenyiTest", XG], ["williamsTest", "williamsTest", XG],
    ["shirleyWilliamsTest", "shirleyWilliamsTest", XG], ["scheffeTest", "scheffeTest", XG], ["ScheffeTest", "scheffePostHoc", XG],
    ["dscfAllPairsTest", "dscfAllPairsTest", XG], ["tamhaneT2Test", "tamhaneT2Test", XG], ["JonckheereTerpstraTest", "jonckheereTest", XG],
    ["tapply", "tapply", XG], ["survdiff", "survdiff", XG],
    ["t.test", "tTest", XG, act], ["wilcox.test", "wilcoxTest", XG, act], ["var.test", "varTest", XG, act],
    ["ansari.test", "ansariTest", XG, act], ["mood.test", "moodTest", XG, act], ["ks.test", "ksTest", XG, act],
    ["friedman.test", "friedmanTest", BLK, act], ["quade.test", "quadeTest", BLK, act],
    ["frdAllPairsConoverTest", "frdAllPairsConoverTest", BLK], ["frdAllPairsNemenyiTest", "frdAllPairsNemenyiTest", BLK],
    ["frdManyOneNemenyiTest", "frdManyOneNemenyiTest", BLK], ["pageTest", "pageTest", BLK],
    ["chisq.test", "chisqTest", PLACES.xy], ["mcnemar.test", "mcnemarTest", PLACES.xy],
  ];
  return rows.map(([fn, exp, levels, o = {}]) => [fn, exp, levels, { kinds: LABEL_KINDS, ...o }]);
}

// the models of a formula: the response, x, the factor f, three rows, all but 6 rows, every row; weights, offset, id
const MODEL = ["default", "x", "f", "three", "keep", "none"];
function modelCatalog() {
  const act = { naAction: true };
  const rows = [
    ["lm", "lm", [...MODEL, "w"], act], ["glm", "glm", [...MODEL, "off"], act], ["aov", "aov", MODEL, act],
    ["glm.nb", "glmNb", [...MODEL, "off"], act], ["rlm", "rlm", MODEL, act], ["nls", "nls", MODEL, act], ["loess", "loess", MODEL, act],
    ["rq", "rq", [...MODEL, "w"], act], ["betareg", "betareg", MODEL, act], ["tobit", "tobit", MODEL, act],
    ["survreg", "survreg", [...MODEL, "w"], act], ["coxph", "coxph", [...MODEL, "w"], act], ["polr", "polr", MODEL, act],
    ["clm", "clm", MODEL, act], ["multinom", "multinom", MODEL, act], ["lda", "lda", MODEL, act], ["naiveBayes", "naiveBayes", MODEL, act],
    ["lmer", "lmer", [...MODEL, "id"], act], ["glmer", "glmer", [...MODEL, "id"], act], ["clmm", "clmm", [...MODEL, "id"], act],
    ["geeglm", "geeglm", [...MODEL, "id"], act], ["coxme", "coxme", [...MODEL, "id"], act], ["survfit", "survfit", MODEL, act],
    ["manova", "manova", MODEL, act], ["xtabs", "xtabs", MODEL], ["aggregate", "aggregate", MODEL],
    ["complete.cases", "completeCases", MODEL], ["model.matrix", "modelMatrix", MODEL],
  ];
  return rows.map(([fn, exp, levels, o = {}]) => [fn, exp, levels, { kinds: LABEL_KINDS, ...o }]);
}

// new data of the predictions: one x, one label (f and s), both in different rows, every x
const NEWDATA = ["default", "label", "both", "all"];
function newdataCatalog() {
  const rows = [
    ["predict.lm", "predict"], ["predict.glm", "glmPredict"], ["predict.nls", "nlsPredict"], ["predict.loess", "predictLoess"],
    ["predict.rq", "rqPredict"], ["predict.betareg", "betaregPredict"], ["predict.survreg", "survregPredict"],
    ["predict.polr", "polrPredict"], ["predict.clm", "clmPredict"], ["predict.multinom", "multinomPredict"],
    ["predict.lda", "ldaPredict"], ["predict.naiveBayes", "naiveBayesPredict"], ["predict.merMod", "lmerPredict"],
    ["predict.glmerMod", "glmerPredict"], ["predict.geeglm", "geePredict"], ["predict.smooth.spline", "predictSmoothSpline"],
    ["predict.basis", "predictBasis"],
  ];
  return rows.map(([fn, exp]) => [fn, exp, NEWDATA, { kinds: LABEL_KINDS }]);
}

// a time series: one value in the middle, the first, the last, three in a row, three scattered
const TSPLACE = ["default", "first", "last", "run3", "scattered"];
function tsCatalog() {
  const act = { naAction: true };
  const rows = [
    ["runmed", "runmed", { opts: ["naAction"], r: { naAction: "na.action" } }], ["acf", "acf", act], ["pacf", "pacf", act], ["ccf", "ccf", act],
    ["spec.pgram", "specPgram", act], ["spectrum", "spectrum", act], ["arima", "arima"], ["arima0", "arima0"], ["ar", "ar"],
    ["HoltWinters", "holtWinters"], ["decompose", "decompose"], ["stl", "stl"], ["filter", "tsFilter"], ["diffinv", "diffinv"],
    ["Box.test", "boxTest"], ["jarque.bera.test", "jarqueBeraTest"], ["adf.test", "adfTest"], ["kpss.test", "kpssTest"],
    ["pp.test", "ppTest"], ["ndiffs", "ndiffs"], ["nsdiffs", "nsdiffs"], ["na.interp", "naInterp"], ["tsclean", "tsclean"],
    ["meanf", "meanf"], ["naive", "naive"], ["snaive", "snaive"], ["rwf", "rwf"], ["ses", "ses"], ["holt", "holt"],
    ["thetaf", "thetaf"], ["croston", "croston"], ["Arima", "forecastArima"], ["BoxCox", "boxCox"], ["InvBoxCox", "invBoxCox"],
    ["BoxCox.lambda", "boxCoxLambda"], ["findfrequency", "findfrequency"], ["ma", "ma"], ["tslm", "tslm"], ["dm.test", "dmTest"],
    ["terasvirta.test", "terasvirtaTest"], ["fft", "fft"], ["convolve", "convolve"], ["spec.taper", "specTaper"],
  ];
  return rows.map(([fn, exp, o = {}]) => [fn, exp, TSPLACE, o]);
}

// a matrix: one cell, a row, a column, every cell
const MATRIX = ["default", "row", "col", "all"];
function matrixCatalog() {
  const rows = [
    ["scale", "scale"], ["crossprod", "crossprod"], ["tcrossprod", "tcrossprod"], ["norm", "norm"], ["det", "det"], ["chol", "chol"],
    ["solve", "solve"], ["qr", "qr"], ["svd", "svd"], ["eigen", "eigen"], ["rcond", "rcond"], ["ginv", "ginv"], ["t", "t"],
    ["kronecker", "kronecker"], ["cov2cor", "cov2cor"], ["cor", "cor", { opts: ["use"] }], ["cov", "cov", { opts: ["use"] }],
    ["mahalanobis", "mahalanobis"], ["prcomp", "prcomp"], ["princomp", "princomp"], ["cancor", "cancor"], ["kmeans", "kmeans"],
    ["dist", "dist"], ["hclust", "hclust"], ["cmdscale", "cmdscale"], ["medpolish", "medpolish", { opts: ["naRm"], r: { naRm: "na.rm" } }],
    ["addmargins", "addmargins"], ["kappa2", "kappa2"], ["icc", "icc"], ["kendall", "kendallW"], ["alpha", "cronbachAlpha"],
    ["CochranQTest", "cochranQTest"], ["mantelhaen.test", "mantelhaenTest"], ["chisq.test", "chisqTest"],
  ];
  return rows.map(([fn, exp, o = {}]) => [fn, exp, MATRIX, o]);
}

const CATALOGS = { elem: elemCatalog, vec: vecCatalog, group: groupCatalog, model: modelCatalog, newdata: newdataCatalog, ts: tsCatalog, matrix: matrixCatalog };

function spec(part) {
  const functions = {};
  for (const [fn, exp, levels, o = {}, placeName = "naPlace"] of CATALOGS[part]()) {
    const factors = [placeName, "naKind", ...Object.keys(o.extra ?? {}), ...(o.opts ?? [])];
    const extra = { [placeName]: ["default", ...levels.filter((l) => l !== "default")], naKind: o.kinds ?? KIND, ...(o.extra ?? {}) };
    const f = { export: exp, factors, extra };
    if (o.r) f.r = o.r;
    if (o.custom) f.custom = o.custom;
    if (o.naAction) {
      f.factors.push("naAction");
      f.custom = [...(f.custom ?? []), "naAction"];
      f.r = { ...(f.r ?? {}), naAction: "na.action" };
      if (o.naAction !== true) f.levels = { naAction: o.naAction };
    }
    if (o.forbidden) f.forbidden = o.forbidden;
    if (functions[fn] !== undefined) throw new Error(`${part}: ${fn} twice`);
    functions[fn] = f;
  }
  return {
    $comment: `The covering arrays of experiments/fuzz1351-na-${part}.R (1.43.0 stage 3, briefs/na-143.ja.md section 3), written by node experiments/na143-arrays.mjs: per function the place of the missing values (extra factor naPlace, or naArg: the argument that gets one), their kind (naKind: default R's NA, or NaN; group labels and data frame columns: null, NaN or undefined in rStats.js) and the option naAction where the function has one.`,
    seeds: [SEED[part]],
    functions,
  };
}

const parts = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CATALOGS);
for (const part of parts) {
  const s = spec(part);
  writeFileSync(`${root}briefs/check-1.35.1/arrays/fuzz1351-na-${part}.json`, `${JSON.stringify(s, null, 2)}\n`);
  console.log(`${part}: ${Object.keys(s.functions).length} functions`);
}
