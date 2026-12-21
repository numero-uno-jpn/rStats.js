// Multivariate and smoothing functions on degenerate data against R (1.34.0, X3; experiments/degenerate134-mvsmooth.R,
// experiments/check134-X3-log.md): a constant column, fewer rows than columns, one or two rows, identical points, a group
// of one, constant within groups, more centres than distinct points, a singular covariance, all weight on one row; few
// distinct x, a constant x or y, one point, a narrow bandwidth, a window wider than the series.
import { describe, it } from "vitest";
import { cancor, cmdscale, cov2cor, covWt, dist, hclust, isoMDS, kmeans, lda, mahalanobis, princomp } from "../src/entries/multivariate.js";
import { prcomp } from "../src/entries/linalg.js";
import { factanal } from "../src/entries/tests.js";
import {
  interpSpline,
  isoreg,
  ksmooth,
  loess,
  lowess,
  predictSpline,
  runmed,
  smoothEnds,
  smoothSpline,
  supsmu,
  tukeySmooth,
} from "../src/entries/smoothing.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134-mvsmooth";
const A = [1.2, 2.3, 3.1, 4.8, 5.0, 6.7];
const B = [2.0, 1.1, 3.9, 3.2, 6.1, 5.5];
const CC = [0.5, 0.9, 0.2, 1.4, 1.1, 0.7];
const M = A.map((v, i) => [v, B[i]!, CC[i]!]);
const MC = A.map((v, i) => [v, B[i]!, 5]);
const G = ["x", "x", "x", "y", "y", "y"];
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
/** a bare R vector (run() keeps it as an array): its elements as the fields "0", "1", ..., with the warnings */
const vec = (v: readonly number[], warnings: readonly string[] = []): Fields => ({ ...v, warnings }) as never;
/** R's as.vector of a matrix given as rows: column-major */
const colMajor = (m: readonly (readonly number[])[]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));
const NO_WARN = { warnings: false } as const;

add("mv.prcomp_const_scale", () => vec(prcomp(MC, { scale: true }).sdev), NO_WARN);
add("mv.prcomp_const", () => vec(prcomp(MC).sdev), NO_WARN);
add("mv.prcomp_one_row", () => vec(prcomp([M[0]!]).sdev), NO_WARN);
add("mv.prcomp_two_rows", () => vec(prcomp(M.slice(0, 2)).sdev), NO_WARN);
add("mv.princomp_n_lt_p", () => { const p = princomp(M.slice(0, 2)); return vec(p.sdev, p.warnings); });
add("mv.princomp_const", () => { const p = princomp(MC); return vec(p.sdev, p.warnings); });
add("mv.princomp_const_cor", () => { const p = princomp(MC, { cor: true }); return vec(p.sdev, p.warnings); });
add("mv.cancor_const", () => { const c = cancor(MC, CC.map((v, i) => [v, A[i]! + B[i]!])); return vec(c.cor, c.warnings); });
add("mv.cancor_n3", () => { const c = cancor(M.slice(0, 3).map((r) => [r[0]!, r[1]!]), CC.slice(0, 3).map((v, i) => [v, B[i]!])); return vec(c.cor, c.warnings); });
add("mv.lda_const_within", () => {
  const f = lda([1, 1, 1, 2, 2, 2].map((v, i) => [v, A[i]!]), G);
  return { svd: f.svd, scaling: colMajor(f.scaling.values), warnings: f.warnings };
});
add("mv.lda_group_one", () => {
  const f = lda(M.map((r) => [r[0]!, r[1]!]), ["x", "x", "x", "y", "y", "z"]);
  return { svd: f.svd, means: colMajor(f.means.values), warnings: f.warnings };
}, { fieldTol: { svd: 1e-6 }, skip: [] });
add("mv.lda_identical_groups", () => {
  const f = lda([1, 2, 3, 1, 2, 3].map((v, i) => [v, [3, 1, 2, 3, 1, 2][i]!]), G);
  return { svd: f.svd, warnings: f.warnings };
});
add("mv.kmeans_more_than_distinct", () => { const k = kmeans([1, 1, 1, 5, 5, 5].map((v) => [v]), 3); return vec(k.cluster, k.warnings); });
add("mv.kmeans_k1", () => { const k = kmeans(M, 1); return { withinss: k.withinss, centers: colMajor(k.centers.values), warnings: k.warnings }; });
const hc = (h: ReturnType<typeof hclust>): Fields => ({ merge: colMajor(h.merge), height: h.height, order: h.order, warnings: h.warnings });
add("mv.hclust_two", () => hc(hclust(dist(M.slice(0, 2)))));
add("mv.hclust_equal", () => {
  // the distances of 4 points all 1, as R's as.dist(matrix(1, 4, 4) - diag(4))
  const d = dist([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]].map((r) => r.map((v) => v / Math.SQRT2)));
  return hc(hclust(d));
});
add("mv.hclust_identical", () => { const h = hclust(dist([[1, 1], [1, 1], [1, 1]])); return { merge: colMajor(h.merge), height: h.height, warnings: h.warnings }; });
add("mv.cmdscale_identical", () => {
  const r = cmdscale(dist([[1, 1], [1, 1], [1, 1]]), { k: 2 });
  return { points: colMajor(r.points.values), eig: r.eig, warnings: r.warnings };
});
add("mv.cmdscale_collinear", () => {
  const r = cmdscale(dist([1, 2, 3, 4].map((v) => [v, 2 * v])), { k: 2 });
  return { eig: r.eig, GOF: r.GOF, warnings: r.warnings };
}, { fieldTol: { eig: 1e-12 } });
add("mv.factanal_const", () => {
  const f = factanal(M.map((r) => [...r, r[0]! + 0.1 * r[1]!, r[1]! - r[2]!, 5]), 1);
  return vec(f.uniquenesses, f.warnings);
});
add("mv.mahalanobis_singular", () => vec(mahalanobis(M.map((r) => [r[0]!, r[1]!]), [3, 3], [[1, 1], [1, 1]])), NO_WARN);
add("mv.cov2cor_zero", () => vec(colMajor(cov2cor([[2, 0], [0, 0]]))), NO_WARN);
add("mv.covwt_one", () => { const r = covWt(M, { wt: [1, 0, 0, 0, 0, 0] }); return { cov: colMajor(r.cov), center: r.center as number[] }; }, NO_WARN);
add("mv.covwt_one_ml", () => { const r = covWt(M, { wt: [1, 0, 0, 0, 0, 0], method: "ML" }); return { cov: colMajor(r.cov), center: r.center as number[] }; }, NO_WARN);
add("mv.isomds_identical", () => { const r = isoMDS(dist([[1, 1], [1, 1], [2, 3], [4, 1]])); return { stress: r.stress, warnings: r.warnings }; });

const XS = [1, 2, 3, 4, 5, 6, 7, 8];
const YS = [2.1, 2.9, 4.2, 3.8, 5.5, 6.1, 5.9, 7.4];
const rep = (v: number, n: number): number[] => new Array<number>(n).fill(v);
add("smooth.sspline_3unique", () => { const s = smoothSpline([1, 1, 2, 2, 3, 3], YS.slice(0, 6)); return vec([s.df], s.warnings); });
add("smooth.sspline_4unique", () => { const s = smoothSpline([1, 2, 3, 4], YS.slice(0, 4)); return { df: s.df, y: s.y, warnings: s.warnings }; }, { tol: 1e-5 });
add("smooth.sspline_const_y", () => { const s = smoothSpline(XS, rep(3, 8)); return { df: s.df, y: s.y, warnings: s.warnings }; }, { tol: 1e-5 });
add("smooth.loess_small", () => { const l = loess(XS.slice(0, 4), YS.slice(0, 4)); return vec(l.fitted, l.warnings); });
add("smooth.loess_const_y", () => { const l = loess(XS, rep(3, 8)); return vec(l.fitted, l.warnings); });
add("smooth.loess_const_x", () => { const l = loess(rep(2, 8), YS); return vec(l.fitted, l.warnings); });
add("smooth.lowess_one", () => vec(lowess([1], [2]).y), NO_WARN);
add("smooth.lowess_const_x", () => vec(lowess(rep(1, 5), YS.slice(0, 5)).y), NO_WARN);
add("smooth.lowess_const_y", () => vec(lowess(XS, rep(3, 8)).y), NO_WARN);
add("smooth.supsmu_small", () => vec(supsmu(XS.slice(0, 3), YS.slice(0, 3)).y), NO_WARN);
add("smooth.supsmu_const_x", () => vec(supsmu(rep(1, 8), YS).y), NO_WARN);
add("smooth.isoreg_const", () => vec(isoreg(XS, rep(3, 8)).yf), NO_WARN);
add("smooth.ksmooth_narrow", () => vec(ksmooth(XS, YS, { kernel: "normal", bandwidth: 0.01, xPoints: [1, 1.5, 2] }).y), NO_WARN);
add("smooth.ksmooth_box_narrow", () => vec(ksmooth(XS, YS, { kernel: "box", bandwidth: 0.5, xPoints: [1, 1.5, 2] }).y), NO_WARN);
add("smooth.runmed_k_gt_n", () => { const r = runmed(YS.slice(0, 5), 7); return vec(r.y, r.warnings); });
add("smooth.runmed_k_eq_n", () => { const r = runmed(YS.slice(0, 5), 5); return vec(r.y, r.warnings); });
add("smooth.smooth_const", () => vec(tukeySmooth(rep(3, 8)).y), NO_WARN);
add("smooth.smooth_short", () => vec(tukeySmooth([1, 5, 2]).y), NO_WARN);
add("smooth.smoothends_short", () => vec(smoothEnds([1, 5, 2], 5)), NO_WARN);
add("smooth.interp_two", () => vec(predictSpline(interpSpline([1, 2], [3, 4]), [1, 1.5, 2]).y), NO_WARN);
add("smooth.interp_const", () => vec(predictSpline(interpSpline(XS.slice(0, 4), rep(3, 4)), [1, 2.5, 4]).y), NO_WARN);

const KNOWN: Record<string, string> = {
  "smooth.sspline_const_y": "a constant response: the GCV criterion is flat (the fit is the constant for every lambda), the df is where each search stops (D0911)",
  "smooth.loess_small": "four points with the default span: the same fit as R, without R's loess warnings (span too small, pseudoinverse; proposed entry, X3)",
  "smooth.loess_const_x": "a constant x: R's local fits are singular (NaN with warnings), rStats.js's pseudoinverse gives the mean of y (proposed entry, X3)",
  "smooth.supsmu_const_x": "all x tied: R smooths the unique x (one value, the mean), rStats.js keeps the tied points (D0816), so its windows are parts of the data",
  "smooth.smoothends_short": "k larger than the series: R's windows are accidents (errors for k >= 2n + 1, odd values otherwise: experiments/degenerate134-probe1.json), rStats.js takes the largest odd k <= n, as runmed (proposed addition to D0910)",
};

describe("multivariate and smoothing functions on degenerate data against R (experiments/degenerate134-mvsmooth.R)", () => {
  it("every call: R's values and warnings, an error where R errors, the listed differences", () => {
    checkDegenerate(EXP, cases, KNOWN);
  });
});
