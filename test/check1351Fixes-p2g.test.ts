// Regression tests of the fixes of 1.35.1 P2g (briefs/check-1.35.1/p2g-done.ja.md): caCoord's default type, its
// symbiplot and its rows/cols as R's cacoord; lda's rank rules as MASS's (tol on standard deviations) and ldaPredict's
// dimen above the dimensions; isoMDS and sammon with a given y (no centring, no turned columns) and sammon's stopping
// rule; interpSpline's nbSpline knots beyond the ends. R's values: experiments/check1351-p2g-fixes1.{R,txt} (R 4.6.2, ca
// 0.72, MASS 7.3-66) and a case of experiments/fuzz1351-smoothing-splines.json (the knots of interpSpline(x * 2^-20,
// y, bSpline = TRUE), divided by 2^-20).
import { describe, expect, it } from "vitest";
import { ca, caCoord, dist, isoMDS, lda, ldaPredict, sammon, type CaCoordMaps, type CaMatrix } from "../src/entries/multivariate.js";
import { interpSpline, type BSpline } from "../src/entries/smoothing.js";

const close = (a: readonly number[], b: readonly number[], tol: number): void => {
  expect(a.length).toBe(b.length);
  a.forEach((x, i) => expect(Math.abs(x - b[i]!), `${i}: ${x} vs ${b[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b[i]!))));
};
/** The columns of a matrix turned to agree with R's first row (SVD signs are a convention) */
const firstRow = (m: CaMatrix, r: readonly number[]): number[] => m.values[0]!.map((v, j) => (Math.sign(v) === Math.sign(r[j]!) ? v : -v));

describe("caCoord as R's cacoord (check1351-p2g-fixes1)", () => {
  const fit = ca({ rows: ["r1", "r2", "r3", "r4"], cols: ["c1", "c2", "c3", "c4"], values: [[5, 9, 2, 6], [12, 4, 7, 3], [3, 14, 11, 9], [8, 6, 10, 13]] });
  it("has R's singular values", () => close(fit.sv, [0.33918500792877659, 0.20195654914263017, 0.15210444868462497], 1e-12));
  it("defaults to the standard coordinates (R's first type)", () => {
    const v = caCoord(fit) as CaCoordMaps;
    close(firstRow(v.rows, [-0.48991347126281365, -1.55855195761340726, 1.36980112846689672]), [-0.48991347126281365, -1.55855195761340726, 1.36980112846689672], 1e-12);
  });
  it("scales both sides by the square roots of the singular values for symbiplot", () => {
    const v = caCoord(fit, { type: "symbiplot" }) as CaCoordMaps;
    close(firstRow(v.rows, [-0.2853236069410528, -0.70040664155472243, 0.53423025262601476]), [-0.2853236069410528, -0.70040664155472243, 0.53423025262601476], 1e-12);
    close(firstRow(v.columns, [0.98183497337322156, -0.27920547285615172, 0.14009515254647814]), [0.98183497337322156, -0.27920547285615172, 0.14009515254647814], 1e-12);
  });
  it("returns the columns for rows: false and for cols: false alone, as R", () => {
    expect((caCoord(fit, { rows: false, cols: false }) as CaMatrix).rows).toEqual(["c1", "c2", "c3", "c4"]);
    expect((caCoord(fit, { cols: false }) as CaMatrix).rows).toEqual(["c1", "c2", "c3", "c4"]);
    expect((caCoord(fit, { rows: true }) as CaMatrix).rows).toEqual(["r1", "r2", "r3", "r4"]);
    expect("columns" in (caCoord(fit, { rows: true, cols: true }) as CaCoordMaps)).toBe(true);
  });
});

describe("lda's rank rules as MASS's (check1351-p2g-fixes1)", () => {
  it("keeps a variable and a direction of a small within-groups variance ratio (an outlier's group)", () => {
    const x = [[11, 13, 17], [18, 16, 12], [4, 10, 8], [11, 9, 19], [410.52, 264.26, 564.78], [6, 8, 12]];
    const fit = lda(x, ["b", "c", "a", "b", "c", "a"]);
    close(fit.svd, [93.50391842391259445, 0.59413018126192174], 1e-9);
    expect(fit.warnings).toEqual([]);
  });
  it("does not call two nearly collinear variables collinear (R: no warning)", () => {
    const data = { g: ["b", "c", "a", "b", "c", "a"], x1: [9.502, 12.807, 11.145, 304.39, 12.339, 9.764], x2: [13.736, 14.193, 10.787, 214.998, 17.12, 9.805] };
    const fit = lda("g ~ x1 + x2", data);
    close(fit.svd, [2.53249657780945681, 0.80692601654462948], 1e-9);
    expect(fit.warnings).toEqual([]);
  });
  it("uses every dimension for a dimen above their number", () => {
    const x = [[1.2, 2.1], [2.3, 1.7], [3.1, 3.9], [4.8, 3.2], [5.2, 5.8], [6.9, 5.1], [7.1, 7.7], [8.4, 6.2]];
    const pr = ldaPredict(lda(x, ["a", "a", "a", "a", "b", "b", "b", "b"]), { dimen: 5 });
    expect(pr.x.values[0]!.length).toBe(1);
    close(pr.x.values.slice(0, 2).map((r) => Math.abs(r[0]!)), [2.8098946259916655, 2.6968600664273308], 1e-10);
  });
});

describe("isoMDS and sammon with a given configuration (check1351-p2g-fixes1)", () => {
  const xm = [[1, 2, 0], [3, 1, 4], [2, 2, 5], [0, 1, 1], [4, 3, 2]];
  const y0 = [[0.5, -1.2], [1.4, 0.3], [-0.7, 2.2], [1.1, -0.4], [0.2, 0.9]];
  it("returns y as given for maxit 0 and niter 0", () => {
    close(isoMDS(dist(xm), { y: y0, maxit: 0 }).points.values.flat(), y0.flat(), 0);
    close(sammon(dist(xm), { y: y0, niter: 0 }).points.values.flat(), y0.flat(), 0);
  });
  it("keeps y's position and orientation through isoMDS's iterations", () => {
    const f = isoMDS(dist(xm), { y: y0, maxit: 3 });
    close(f.points.values.flat(), [-0.88866098789249004, -3.43780289249602689, 1.43296580106667304, 3.17917559404036787, 6.64558587881903318,
      5.60686128317464139, 1.09088705463069280, -4.26914184822617848, -5.78077774662390897, 0.72090786350719416], 1e-8);
    close([f.stress], [19.813653825621767], 1e-10);
  });
  it("tests sammon's stopping rule every 10 iterations against the stress 10 before", () => {
    const xs = [[100000012.823, 100000011.986, 100000009.62], [100000012.823, 100000015.629, 100000006.758], [100000012.823, NaN, 100000010.297]];
    const s = sammon(dist(xs), { y: [[-1.462, 0.904], [0.85, 1.189], [1.671, 1.19]], k: 2, magic: 0.5 });
    expect(s.trace.at(-1)!.iteration).toBe(30);
    close([s.stress], [4.3267366594177079e-8], 1e-4);
    close(s.points.values.flat(), [-0.97316480247670378, -1.37504093717053544, 2.2318407130965574, 1.97155672019165595, -1.25867591061985351, -0.59651578302112063], 1e-6);
  });
});

describe("interpSpline's B-spline form as R's (fuzz1351-smoothing-splines)", () => {
  it("shifts the first and last three knots by x[4] - x[1] and x[n] - x[n-3] beyond the ends", () => {
    const s = interpSpline([0.411, 1.462, 3.798, 7.684, 7.741], [1, 3, 2, 5, 4], { bSpline: true }) as BSpline;
    close(s.knots, [-6.862, -5.811, -3.475, 0.411, 1.462, 3.798, 7.684, 7.741, 10.077, 13.963, 14.02], 1e-12);
  });
});
