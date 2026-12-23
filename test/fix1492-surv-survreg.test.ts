import { describe, expect, it } from "vitest";
import { survfit, survreg, survregPredict, survregResiduals } from "../src/index.js";

const t = [2, 5, 3, 9, 4, 12, 7, 8, 1, 15];
const e = [1, 1, 0, 1, 0, 1, 1, 1, 1, 1];
const x = [[0], [1], [0], [1], [0], [1], [1], [0], [0], [1]];
const cluster = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5];

describe("survregPredict standard errors of a robust fit", () => {
  for (const dist of ["weibull", "gaussian"] as const) {
    it(`come from var, the robust variance (${dist})`, () => {
      const r = survreg(t, e, x, { cluster, dist });
      const se = survregPredict(r, { newX: [[0], [1]], seFit: true, type: "lp" }) as { seFit: number[] };
      const v = r.var;
      expect(se.seFit[0]!).toBeCloseTo(Math.sqrt(v[0]![0]!), 12);
      expect(se.seFit[1]!).toBeCloseTo(Math.sqrt(v[0]![0]! + 2 * v[0]![1]! + v[1]![1]!), 12);
    });
  }
});

describe("survreg: a response of extreme size", () => {
  const fits = (k: number, robust: boolean) => survreg(t.map((v) => v * k), e, x, { dist: "gaussian", robust });
  for (const robust of [false, true]) {
    const a = fits(1, robust);
    const seA = (survregPredict(a, { seFit: true }) as { seFit: number[] }).seFit;
    for (const k of [1e200, 1e-200]) {
      it(`seFit, dfbeta and the ld residuals scale with the response (${k}, robust ${robust})`, () => {
        const b = fits(k, robust);
        const seB = (survregPredict(b, { seFit: true }) as { seFit: number[] }).seFit;
        seB.forEach((v, i) => expect(v / k / seA[i]!).toBeCloseTo(1, 8));
        b.se.slice(0, 2).forEach((v, i) => expect(v / k / a.se[i]!).toBeCloseTo(1, 8));
        for (const type of ["ldcase", "ldresp", "ldshape"] as const) {
          const ra = survregResiduals(a, { type }) as number[];
          (survregResiduals(b, { type }) as number[]).forEach((v, i) => expect(v).toBeCloseTo(ra[i]!, 8));
        }
        const da = survregResiduals(a, { type: "dfbeta" }) as number[][];
        (survregResiduals(b, { type: "dfbeta" }) as number[][]).forEach((row, i) => {
          expect(row[0]! / k).toBeCloseTo(da[i]![0]!, 8);
          expect(row[2]!).toBeCloseTo(da[i]![2]!, 8);
        });
      });
    }
  }
});

describe("survfit: robust variance with id and weights that change within a subject", () => {
  const time = [2, 5, 3, 7], status = [0, 1, 1, 0], start = [0, 2, 0, 0], id = [1, 1, 2, 3];
  for (const [ctype, stype] of [[1, 1], [2, 1]] as const) {
    it(`is the infinitesimal jackknife by subject (ctype ${ctype}, stype ${stype})`, () => {
      const w = [0.5, 3.5, 1.5, 1.2];
      const fit = (ww: number[]) => survfit(time, status, { start, id, weights: ww, ctype, stype });
      const f = fit(w);
      // the derivative of the curve by a factor on all of one subject's weights
      const h = 1e-5;
      const v = f.surv.map(() => 0), vH = f.surv.map(() => 0);
      for (const k of [1, 2, 3]) {
        const up = fit(w.map((q, i) => (id[i] === k ? q * (1 + h) : q)));
        const down = fit(w.map((q, i) => (id[i] === k ? q * (1 - h) : q)));
        up.surv.forEach((s, j) => (v[j]! += ((s - down.surv[j]!) / (2 * h)) ** 2));
        up.cumhaz.forEach((s, j) => (vH[j]! += ((s - down.cumhaz[j]!) / (2 * h)) ** 2));
      }
      if (ctype === 1) f.stdErr.forEach((s, j) => expect(s).toBeCloseTo(Math.sqrt(v[j]!), 7));
      f.stdChaz.forEach((s, j) => expect(s).toBeCloseTo(Math.sqrt(vH[j]!), 7));
    });
  }
});

describe("survfit: se(rmean) with huge or tiny case weights", () => {
  for (const w of [1e200, 1e-200]) {
    it(`is that of weights 1 divided by sqrt(w) (${w})`, () => {
      const one = survfit([1, 2, 3, 4], [1, 1, 1, 0]);
      const f = survfit([1, 2, 3, 4], [1, 1, 1, 0], { weights: [w, w, w, w], robust: false });
      expect((f.seRmean[0]! * Math.sqrt(w)) / one.seRmean[0]!).toBeCloseTo(1, 10);
    });
  }
});
