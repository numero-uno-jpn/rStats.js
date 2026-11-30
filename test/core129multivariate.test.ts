// 1.29.0: multivariate basics against R (experiments/core129-multivariate.json, core129-log.md 3)
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cov } from "../src/descriptive/cov.js";
import { solve } from "../src/linalg/solve.js";
import { cov2cor, covWt, mahalanobis, princomp, princompPredict, princompSummary, promax, varimax } from "../src/multivariate/princomp.js";

const R = JSON.parse(readFileSync(new URL("../experiments/core129-multivariate.json", import.meta.url), "utf8"));
const close = (got: number[] | number[][], want: unknown, tol = 1e-12): void => {
  const g = (got as unknown[]).flat() as number[];
  const w = (Array.isArray(want) ? want : [want]).flat() as number[];
  expect(g.length).toBe(w.length);
  g.forEach((v, i) => expect(Math.abs(v - w[i]!), `#${i}: ${v} vs ${w[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(w[i]!))));
};
/** columns equal up to sign */
const closeUpToSign = (got: number[][], want: number[][], tol = 1e-10): void => {
  const k = want[0]!.length;
  for (let j = 0; j < k; j++) {
    const s = Math.sign(got.reduce((a, r, i) => a + r[j]! * want[i]![j]!, 0)) || 1;
    close(got.map((r) => r[j]! * s), want.map((r) => r[j]!), tol);
  }
};

const X = [[2.1, 1.0, 10], [3.4, 0.7, 12], [1.9, 1.5, 9], [5.2, 2.2, 15], [4.4, 1.9, 14], [3.3, 1.1, 11], [2.8, 0.9, 10], [6.1, 2.8, 18]];
const mean = X[0]!.map((_, j) => X.reduce((a, r) => a + r[j]!, 0) / X.length);
const S = cov(X) as number[][];

describe("mahalanobis, covWt, cov2cor", () => {
  it("mahalanobis", () => {
    close(mahalanobis(X, mean, S), R.mahal);
    close(mahalanobis(X, mean, solve(S), { inverted: true }), R.mahal_inverted);
    close(mahalanobis([3, 1, 12], mean, S), R.mahal_vector);
  });
  it("covWt", () => {
    const w = [1, 2, 1, 0.5, 3, 1, 0, 2];
    const a = covWt(X, { wt: w });
    close(a.cov, R.covwt.cov);
    close(a.center as number[], R.covwt.center);
    expect(a.nObs).toBe(R.covwt["n.obs"]);
    close(a.wt!, R.covwt.wt);
    const b = covWt(X, { wt: w, method: "ML", cor: true });
    close(b.cov, R.covwt_ml_cor.cov);
    close(b.cor!, R.covwt_ml_cor.cor);
    const c = covWt(X, { center: false });
    close(c.cov, R.covwt_nocenter.cov);
    expect(c.center).toBe(false);
    close(covWt(X, { center: [3, 1, 12] }).cov, R.covwt_given_center.cov);
    close(cov2cor(S), R.cov2cor);
  });
});

describe("princomp", () => {
  it("covariance, correlation, predict, summary, covmat", () => {
    const pc = princomp(X);
    close(pc.sdev, R.princomp.sdev);
    closeUpToSign(pc.loadings, R.princomp.loadings);
    close(pc.center, R.princomp.center);
    expect(pc.nObs).toBe(8);
    // scores: the same columns up to the loadings' signs
    closeUpToSign(pc.scores!, R.princomp.scores);
    const pc2 = princomp(X, { cor: true });
    close(pc2.sdev, R.princomp_cor.sdev);
    close(pc2.scale, R.princomp_cor.scale);
    closeUpToSign(pc2.loadings, R.princomp_cor.loadings);
    closeUpToSign(pc2.scores!, R.princomp_cor.scores);
    close(princompSummary(pc).proportion, R.princomp_importance);
    closeUpToSign(princompPredict(pc, [[3, 1, 12], [4, 2, 13]]), R.princomp_predict);
    const pc3 = princomp(null, { covmat: S });
    close(pc3.sdev, R.princomp_covmat.sdev);
    expect(pc3.nObs).toBeNaN();
    // each column's largest absolute element positive (Choice 4)
    for (let j = 0; j < 3; j++) {
      const col = pc.loadings.map((r) => r[j]!);
      expect(col.reduce((a, v) => (Math.abs(v) > Math.abs(a) ? v : a), 0)).toBeGreaterThan(0);
    }
  });
});

describe("varimax and promax", () => {
  const L = [[0.8, 0.2], [0.7, 0.3], [0.6, 0.1], [0.2, 0.7], [0.1, 0.8], [0.3, 0.6]];
  it("as R", () => {
    const v = varimax(L);
    close(v.loadings, R.varimax.loadings, 1e-10);
    close(v.rotmat, R.varimax.rotmat, 1e-10);
    const v2 = varimax(L, { normalize: false });
    close(v2.loadings, R.varimax_nonorm.loadings, 1e-10);
    close(v2.rotmat, R.varimax_nonorm.rotmat, 1e-10);
    const p = promax(L);
    close(p.loadings, R.promax.loadings, 1e-10);
    close(p.rotmat, R.promax.rotmat, 1e-10);
    const p3 = promax(L, { m: 3 });
    close(p3.loadings, R.promax_m3.loadings, 1e-10);
    close(p3.rotmat, R.promax_m3.rotmat, 1e-10);
  });
});
