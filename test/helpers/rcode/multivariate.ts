// The cases of the multivariate analyses (src/rcode/multivariate.ts).
//
// Written for rStats.js.

import { ref, type AreaCase, type Columns } from "./area.js";

const n = 24;
const seq = Array.from({ length: n }, (_, i) => i);
const g = seq.map((i) => ["a", "b", "c"][i % 3]!);
const x1 = seq.map((i) => Math.round(100 * (Math.sin(i * 1.3) + (i % 3) * 1.5)) / 100);
const x2 = seq.map((i) => Math.round(100 * (Math.cos(i * 0.77 + 1) - (i % 3) * 0.7)) / 100);
const x3 = seq.map((i) => Math.round(100 * (Math.sin(i * i) + (i % 5) / 3)) / 100);
const X = seq.map((i) => [x1[i]!, x2[i]!, x3[i]!]);
const f = seq.map((i) => (i % 5 < 2 ? "yes" : "no"));
const q = seq.map((i) => ["low", "mid", "high"][(i * i + (i % 3)) % 3]!);
const named = { rows: seq.map((i) => `r${i + 1}`), cols: ["u", "v", "w"], values: X };
const w = seq.map((i) => 1 + (i % 4));
const data: Columns = { g, x1, x2, x3, f, q, m: x1.map((v, i) => (i === 3 ? null : v)) };
const counts = [[10, 5, 3, 7], [4, 12, 6, 2], [2, 7, 15, 5], [6, 3, 8, 9]];
const cats = { rows: null, cols: ["a", "b", "c", "d"], values: seq.map((i) => [["x", "y"][i % 2]!, ["u", "v", "w"][(i * i) % 3]!, ["p", "q"][Math.floor(i / 5) % 2]!, ["k", "l"][Math.floor(i / 3) % 2]!]) };
const L = [[0.8, 0.1], [0.7, 0.2], [0.2, 0.9], [0.1, 0.6], [0.5, 0.4]];
const S = [[4, 1.2, 0.5], [1.2, 3, 0.4], [0.5, 0.4, 2]];
const start = seq.map((i) => [Math.round(1000 * x1[i]!) / 1000, x3[i]!]);

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Pair { r: string; js: (r: Any) => unknown }
const c = (fn: string, name: string, args: unknown[], pair: Pair, more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${name}`, fn, args, ...pair, ...more });
const near = { tolerance: 1e-6, absolute: 1e-8 };
const rows = (m: Any): number[][] => (Array.isArray(m) || m?.values === undefined ? m : m.values) as number[][];
const abs = (m: Any): number[][] => rows(m).map((r) => r.map(Math.abs));
const DIST: Pair = { r: "function(x) c(x)", js: (r) => r.values };
const VALUE: Pair = { r: "function(x) c(t(as.matrix(x)))", js: (r) => rows(r) };
const TREE: Pair = { r: "function(x) c(t(x$merge), x$height, x$order)", js: (r) => [r.merge, r.height, r.order] };
const KM: Pair = { r: "function(x) c(x$cluster, t(x$centers), x$withinss)", js: (r) => [r.cluster, r.centers.values, r.withinss] };
const CK: Pair = { r: "function(x) c(x$cluster, x$centers, x$withinss, x$size)", js: (r) => [r.cluster, r.centers, r.withinss, r.size] };
const CI: Pair = { r: "function(x) x$brks", js: (r) => r.brks };
const MDS: Pair = { r: "function(x) c(abs(t(x$points)), x$GOF)", js: (r) => [abs(r.points), r.GOF] };
const STRESS: Pair = { r: "function(x) c(abs(t(x$points)), x$stress)", js: (r) => [abs(r.points), r.stress] };
const CA: Pair = { r: "function(x) c(x$sv, x$rowmass, x$rowdist, x$rowinertia, abs(t(x$rowcoord)), x$colmass, x$coldist, x$colinertia, abs(t(x$colcoord)))", js: (r) => [r.sv, r.rowmass, r.rowdist, r.rowinertia, abs(r.rowcoord), r.colmass, r.coldist, r.colinertia, abs(r.colcoord)] };
const MJ: Pair = { r: "function(x) { k <- x$sv > 1e-6; c(x$sv[k], x$colmass, x$coldist, x$colinertia, abs(t(x$colcoord[, which(k)])))}", js: (r) => { const k = (r.sv as number[]).map((v) => v > 1e-6); return [r.sv.filter((v: number) => v > 1e-6), r.colmass, r.coldist, r.colinertia, abs(r.colcoord).map((row) => row.filter((_, j) => k[j]))]; } };
const COORD: Pair = { r: "function(x) c(abs(t(x$rows)), abs(t(x$columns)))", js: (r) => [abs(r.rows), abs(r.columns)] };
const LDA: Pair = { r: "function(x) c(x$prior, x$counts, t(x$means), abs(t(x$scaling)), x$svd)", js: (r) => [r.prior, r.counts, r.means.values, abs(r.scaling), r.svd] };
const POST: Pair = { r: "function(x) c(as.integer(x$class), t(x$posterior), abs(t(x$x)))", js: (r) => [r.class.map((v: string) => "abc".indexOf(v) + 1), r.posterior.values, abs(r.x)] };
const PC: Pair = { r: "function(x) c(x$sdev, abs(t(unname(x$loadings[]))), x$center, x$scale)", js: (r) => [r.sdev, abs(r.loadings), r.center, r.scale] };
const NB: Pair = { r: "function(x) c(x$apriori, lapply(unname(x$tables), function(t) t(unname(t[]))))", js: (r) => [r.apriori, ...r.predictors.map((p: string) => { const t = r.tables[p]; return t.kind === "numeric" ? t.mean.map((m: number, i: number) => [m, t.sd[i]]) : t.prob; })] };
const ROT: Pair = { r: "function(x) c(t(unname(x$loadings[])), t(x$rotmat))", js: (r) => [r.loadings, r.rotmat] };
const MAN: Pair = { r: "function(x) lapply(unname(x), function(s) c(t(s)))", js: (r) => ["Pillai", "Wilks", "Hotelling-Lawley", "Roy"].map((k) => r[k].values) };
const made = (fn: string, args: unknown[]): Partial<AreaCase> => ({ made: { fit: { fn, args } }, ...near });
const D = made("dist", [X]);

export const multivariateCases: AreaCase[] = [
  ...["euclidean", "maximum", "manhattan", "canberra", "binary"].map((method) => c("dist", method, [X, { method, labels: seq.map(String) }], DIST)),
  c("dist", "minkowski", [named, { method: "minkowski", p: 3, diag: true, upper: false }], DIST),
  c("dist", "vector", [x1], DIST),
  c("dist", "columns", [{ x1, x2 }], DIST),
  c("asDist", "plain", [[[0, 1, 2], [1, 0, 3], [2, 3, 0]], { diag: true, upper: true, labels: ["a", "b", "c"] }], DIST),
  ...["complete", "single", "average", "mcquitty", "ward.D", "ward.D2"].map((method) => c("hclust", method, [ref("fit"), { method }], TREE, D)),
  c("hclust", "members", [ref("fit"), { method: "average", members: w }], TREE, D),
  c("cutree", "k", [ref("tree"), { k: 4 }], { r: "function(x) c(x)", js: (r) => r.values }, { made: { fit: { fn: "dist", args: [X] }, tree: { fn: "hclust", args: [ref("fit")] } } }),
  c("cutree", "h", [ref("tree"), { h: 1.5 }], { r: "function(x) c(x)", js: (r) => r.values }, { made: { fit: { fn: "dist", args: [X] }, tree: { fn: "hclust", args: [ref("fit")] } } }),
  c("cutree", "several", [ref("tree"), { k: [2, 5] }], { r: "function(x) c(t(x))", js: (r) => rows(r) }, { made: { fit: { fn: "dist", args: [X] }, tree: { fn: "hclust", args: [ref("fit")] } } }),
  c("kmeans", "centers", [X, [X[0]!, X[1]!, X[2]!]], KM),
  ...["Lloyd", "MacQueen", "Forgy"].map((algorithm) => c("kmeans", algorithm, [named, [X[0]!, X[1]!, X[2]!], { algorithm, iterMax: 50 }], KM)),
  c("kmeans", "random", [X, 3, { nstart: 4 }], KM, { seed: 3 }),
  c("kmeans", "columns", [{ x1, x2 }, 2], KM, { seed: 5 }),
  c("ckmeans", "plain", [x1, 3], CK),
  c("ckmeans", "range", [x1, [1, 6], { estimateK: "BIC 3.4.12", method: "quadratic" }], CK),
  c("ckmeans", "default", [x1], CK),
  c("ckmeans", "weights", [x1, 4, { y: w, method: "loglinear" }], CK),
  ...["equal", "pretty", "quantile", "fisher", "jenks", "maximum", "hclust"].map((style) => c("classIntervals", style, [x1, 4, { style }], CI)),
  c("classIntervals", "default", [x1], CI),
  c("classIntervals", "options", [x1, 4, { style: "quantile", type: 6, intervalClosure: "right", dataPrecision: 1, warnSmallN: false }], CI),
  c("classIntervals", "linkage", [x1, 4, { style: "hclust", method: "average" }], CI),
  c("classIntervals", "sd", [x1, undefined, { style: "sd", sdM: [-1, 0, 1] }], CI),
  c("classIntervals", "fixed", [x1, 3, { style: "fixed", fixedBreaks: [-2, 0, 2, 5], dataPrecision: null }], CI),
  c("classIntervals", "headtails", [x1, undefined, { style: "headtails", thr: 0.6 }], CI),
  c("classIntervals", "box", [x1, undefined, { style: "box", iqrMult: 1 }], CI),
  c("classIntervals", "dpih", [x1, undefined, { style: "dpih", level: 1, scalest: "stdev", gridsize: 301, rangeX: [-2, 5], truncate: true }], CI, near),
  c("classIntervals", "kmeans", [x1, 3, { style: "kmeans", algorithm: "Hartigan-Wong", iterMax: 20, nstart: 5, rtimes: 2 }], CI, { seed: 2 }),
  c("classIntervals", "bclust", [x1, 3, { style: "bclust", rtimes: 1, iterBase: 5, baseCenters: 8, hclustMethod: "complete" }], CI, { seed: 2 }),
  c("classIntervals", "sample", [x1, 3, { style: "fisher", largeN: 10, sampProp: 0.4, warnLargeN: true }], CI, { seed: 2 }),
  c("cmdscale", "plain", [ref("fit")], MDS, D),
  c("cmdscale", "options", [ref("fit"), { k: 1, add: true, xRet: true }], MDS, D),
  c("cmdscale", "matrix", [[[0, 1, 2, 3], [1, 0, 3, 2], [2, 3, 0, 2.5], [3, 2, 2.5, 0]]], MDS, near),
  c("isoMDS", "start", [ref("fit"), { y: start, k: 2, maxit: 30, tol: 1e-4, p: 2 }], STRESS, D),
  c("sammon", "start", [ref("fit"), { y: start, k: 2, niter: 60, magic: 0.2, tol: 1e-5 }], STRESS, D),
  c("silhouette", "plain", [w, ref("fit")], { r: "function(x) c(x[, 2], x[, 3])", js: (r) => [r.neighbor, r.silWidth] }, D),
  c("cancor", "plain", [X.map((r) => r.slice(0, 2)), X.map((r) => [r[2]!])], { r: "function(x) c(x$cor, abs(x$xcoef[, 1]), abs(x$ycoef[, 1]), x$xcenter, x$ycenter)", js: (r) => [r.cor, abs(r.xcoef).map((v) => v[0]), abs(r.ycoef).map((v) => v[0]), r.xcenter, r.ycenter] }, near),
  c("cancor", "options", [X, x1.map((v, i) => [v + x3[i]! ** 2, w[i]!]), { xcenter: false, ycenter: [1, 2], xNames: ["a", "b", "c"], yNames: ["d", "e"] }], { r: "function(x) c(x$cor, abs(t(x$xcoef[, 1:2])), abs(t(x$ycoef[, 1:2])))", js: (r) => [r.cor, abs(r.xcoef), abs(r.ycoef)] }, near),
  c("covWt", "plain", [X], { r: "function(x) c(x$cov, x$center, x$n.obs)", js: (r) => [r.cov, r.center, r.nObs] }),
  c("covWt", "options", [{ x1, x2 }, { wt: w.map((v) => v / 60), cor: true, center: [0.5, 0], method: "ML" }], { r: "function(x) c(x$cov, x$center, x$wt, x$cor)", js: (r) => [rows(r.cov), r.center, r.wt, rows(r.cor)] }),
  c("cov2cor", "plain", [S], VALUE),
  c("mahalanobis", "plain", [X, [0, 0, 1], S], VALUE),
  c("mahalanobis", "inverted", [[1, 2, 3], [0, 0, 1], S, { inverted: true }], VALUE),
  c("ca", "plain", [counts], CA, near),
  c("ca", "options", [{ rows: ["a", "b", "c", "d"], cols: null, values: counts }, { nd: 1, suprow: 2, supcol: [4] }], { r: "function(x) c(x$sv, abs(x$rowcoord[, 1]), abs(x$colcoord[, 1]))", js: (r) => [r.sv, abs(r.rowcoord).map((v) => v[0]), abs(r.colcoord).map((v) => v[0])] }, near),
  c("caCoord", "default", [ref("fit")], COORD, made("ca", [counts])),
  ...["principal", "symmetric", "rowprincipal", "colprincipal", "symbiplot", "rowgab", "colgab", "rowgreen", "colgreen"].map((type) => c("caCoord", type, [ref("fit"), { type, dim: [1, 2] }], COORD, made("ca", [counts]))),
  c("caCoord", "rows", [ref("fit"), { rows: true, cols: false }], { r: "function(x) abs(c(t(x)))", js: (r) => abs(r.rows ?? r) }, made("ca", [counts])),
  c("caSummary", "plain", [ref("fit")], { r: "function(x) c(t(x$scree))", js: (r) => r.scree.values }, made("ca", [{ rows: ["a", "b", "c", "d"], cols: ["p", "q", "r", "s"], values: counts }])),
  c("mjca", "plain", [cats], MJ, near),
  c("mjca", "mixed-case", [{ rows: cats.rows, cols: cats.cols.map((n, i) => (i === 0 ? "q 1" : n)), values: cats.values.map((r) => r.map((v, i) => (i === 0 ? { [cats.values[0]![0]!]: "a" }[v] ?? `B${v}` : v))) }], { r: "function(x) c(x$sv, x$colmass)", js: (r) => [r.sv, r.colmass] }, near),
  c("mjca", "burt", [cats, { lambda: "Burt", nd: 2, reti: true, ps: "/" }], { r: "function(x) c(x$sv[1:2], x$colmass)", js: (r) => [r.sv.slice(0, 2), r.colmass] }, near),
  c("mjca", "indicator", [cats, { lambda: "indicator" }], MJ, near),
  c("mjca", "supplementary", [cats, { supcol: 4, lambda: "Burt" }], { r: "function(x) x$sv[x$sv > 1e-6]", js: (r) => r.sv.filter((v: number) => v > 1e-6) }, near),
  c("lda", "plain", [X, g], LDA, near),
  c("lda", "options", [X, g, { prior: [0.2, 0.3, 0.5], tol: 1e-5, method: "moment", xNames: ["u", "v", "w"], groupLevels: ["c", "a", "b"], naAction: "fail" }], LDA, near),
  c("lda", "cv", [X, g, { CV: true }], { r: "function(x) c(t(x$posterior))", js: (r) => rows(r.posterior) }, near),
  c("lda", "formula", ["g ~ m + x2 + f", ref("d"), { naAction: "omit", levels: { g: ["b", "a", "c"] } }], LDA, { frames: { d: data }, ...near }),
  c("ldaPredict", "plain", [ref("fit")], POST, made("lda", [X, g])),
  c("ldaPredict", "options", [ref("fit"), { newdata: X.slice(0, 5), prior: [0.2, 0.3, 0.5], dimen: 1, method: "plug-in" }], POST, made("lda", [X, g])),
  c("ldaPredict", "newdata", [ref("fit"), { newdata: { x1: [0, 3], x2: [1, -1] } }], POST, { ...made("lda", ["g ~ x1 + x2", ref("d")]), frames: { d: data } }),
  c("naiveBayes", "formula", ["g ~ x1 + f + q", ref("d"), { naAction: "omit" }], NB, { frames: { d: data } }),
  c("naiveBayes", "written", ["g ~ m + q", { ...data }, { laplace: 1, levels: { g: ["c", "b", "a"], q: ["low", "mid", "high"] } }], NB),
  c("naiveBayes", "blank", [{ q: ["x", "", "y", "y", "", "x"] }, ["u", "u", "v", "v", "u", "v"], { laplace: 1 }], NB),
  c("naiveBayes", "columns", [{ x1, q }, g, { laplace: 0.5 }], NB),
  c("naiveBayes", "matrix", [X, g, { names: ["u", "v", "w"], levels: { y: ["b", "a", "c"] } }], NB),
  c("naiveBayesPredict", "class", [ref("fit"), ref("d")], { r: "function(x) as.integer(x)", js: (r) => (r.class ?? r).map((v: string) => "abc".indexOf(v) + 1) }, { made: { fit: { fn: "naiveBayes", args: ["g ~ x1 + x2", ref("d")] } }, frames: { d: data } }),
  c("naiveBayesPredict", "raw", [ref("fit"), { x1: [0, 3], q: ["low", "high"] }, { type: "raw", threshold: 0.01, eps: 0.001 }], { r: "function(x) c(t(x))", js: (r) => rows(r.raw ?? r) }, { made: { fit: { fn: "naiveBayes", args: ["g ~ x1 + q", ref("d")] } }, frames: { d: data } }),
  c("princomp", "plain", [X], { r: "function(x) c(x$sdev, abs(t(unname(x$loadings[]))), abs(t(x$scores)))", js: (r) => [r.sdev, abs(r.loadings), abs(r.scores)] }, near),
  c("princomp", "options", [X, { cor: true, scores: false }], PC, near),
  c("princomp", "covmat", [null, { covmat: S }], { r: "function(x) c(x$sdev, abs(t(unname(x$loadings[]))))", js: (r) => [r.sdev, abs(r.loadings)] }, near),
  c("princompSummary", "plain", [ref("fit")], { r: "function(x) x$sdev", js: (r) => r.sdev }, made("princomp", [X])),
  c("princompPredict", "plain", [ref("fit"), X.slice(0, 4)], { r: "function(x) abs(c(t(x)))", js: (r) => abs(r) }, made("princomp", [X])),
  c("varimax", "plain", [L], ROT, near),
  c("varimax", "options", [L, { normalize: false, eps: 1e-10 }], ROT, near),
  c("promax", "plain", [L], ROT, near),
  c("promax", "power", [L, { m: 3 }], ROT, near),
  c("manova", "plain", ["cbind(x1, x2) ~ g + f", ref("d")], { r: "function(x) c(t(crossprod(residuals(x))), x$df.residual)", js: (r) => [r.residualSSP, r.residualDf] }, { frames: { d: data }, ...near }),
  c("manova", "options", ["cbind(m, x2) ~ g", { ...data }, { tol: 1e-8, naAction: "omit", singularResiduals: true }], { r: "function(x) c(t(crossprod(residuals(x))), x$df.residual)", js: (r) => [r.residualSSP, r.residualDf] }, near),
  c("manovaSummary", "plain", [ref("fit")], MAN, { made: { fit: { fn: "manova", args: ["cbind(x1, x2) ~ g + f", ref("d")] } }, frames: { d: data }, ...near }),
  c("manovaSummary", "options", [ref("fit"), { intercept: true, tol: 1e-8 }], MAN, { made: { fit: { fn: "manova", args: ["cbind(x1, x2) ~ g + f", ref("d")] } }, frames: { d: data }, ...near }),
];
