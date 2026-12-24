// 1.49.2, second reading of htest-3: the direction of the markers in Obuchowski's covariance (F3), ignored `auc` (F6),
// the partial area of a smoothed curve (F7) and the dataUsage of timeROCConfint (F8)
import { describe, expect, it } from "vitest";
import { auc, roc } from "../src/htest/roc.js";
import { covRoc, powerRocTest, varRoc } from "../src/htest/rocVar.js";
import { smoothRoc } from "../src/htest/smoothRoc.js";
import { timeROC, timeROCConfint } from "../src/htest/timeROC.js";

const y = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1];
const p = [1, 2, 3, 5, 7, 9, 4, 6, 8, 10, 11, 12];
const q = [2, 1, 5, 3, 9, 6, 7, 4, 10, 8, 12, 11];
const neg = (v: number[]): number[] => v.map((x) => -x);

describe("Obuchowski's covariance does not depend on the sign of a marker", () => {
  const [A, B, N] = [roc(y, p), roc(y, q), roc(y, neg(p))];
  const o = { method: "obuchowski" } as const;
  it("the curve of -p is the curve of p", () => {
    expect(N.direction).not.toBe(A.direction);
    expect(N.sensitivities).toEqual(A.sensitivities);
  });
  it.each([undefined, [1, 0.6]])("covRoc and powerRocTest, partialAuc %s", (partialAuc) => {
    const opts = partialAuc === undefined ? o : { ...o, partialAuc };
    const full = covRoc(B, A, opts).value;
    expect(covRoc(B, N, opts).value).toBe(full);
    expect(covRoc(N, B, opts).value).toBe(covRoc(A, B, opts).value);
    expect(powerRocTest(B, N, opts).power).toBe(powerRocTest(B, A, opts).power);
    // both against the other direction
    expect(covRoc(roc(y, neg(q)), N, opts).value).toBe(full);
    expect(varRoc(N, opts).value).toBe(varRoc(A, opts).value);
  });
});

describe("powerRocTest with curves", () => {
  const [A, B] = [roc(y, p), roc(y, q)];
  it("refuses auc", () => {
    expect(() => powerRocTest(A, { auc: 0.6 })).toThrow(/'auc'/);
    expect(() => powerRocTest(A, B, { auc: 0.6 })).toThrow(/'auc'/);
  });
  it("takes auc: undefined", () => {
    expect(powerRocTest(A, { auc: undefined as unknown as number }).power).toBe(powerRocTest(A).power);
  });
});

describe("auc of a smoothed curve, partial", () => {
  const s = smoothRoc(roc(y, p));
  // trapezoids of the curve's points over false positive rates [0, 0.2], by hand
  const byHand = (() => {
    const pts = s.specificities.map((sp, i) => [1 - sp, s.sensitivities[i]!] as const).sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    let area = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1]!, [x1, y1] = pts[i]!;
      const lo = Math.max(x0, 0), hi = Math.min(x1, 0.2);
      if (hi <= lo) continue;
      const at = (x: number): number => y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      area += ((hi - lo) * (at(lo) + at(hi))) / 2;
    }
    return area;
  })();
  it("uncorrected", () => {
    expect(auc(s as never, { partialAuc: [1, 0.8] }).auc).toBeCloseTo(byHand, 12);
  });
  it("McClish's correction", () => {
    expect(auc(s as never, { partialAuc: [1, 0.8], correct: true }).auc).toBeCloseTo((1 + (byHand - 0.02) / (0.2 - 0.02)) / 2, 12);
  });
  it("below the diagonal", () => {
    const flat = { ...s, sensitivities: [1, 0, 0], specificities: [0, 0, 1] };
    expect(() => auc(flat as never, { partialAuc: [1, 0.8], correct: true })).toThrow(/diagonal/);
  });
});

describe("timeROCConfint's dataUsage", () => {
  it("without competing risks", () => {
    const T = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], delta = [1, 0, 1, 1, 0, 1, 0, 1, 0, 1], marker = [9, 8, NaN, 6, 5, 7, 3, 4, 1, 2];
    const fit = timeROC(T, delta, marker, { times: [5], iid: true });
    expect(timeROCConfint(fit).dataUsage).toEqual(fit.dataUsage);
    expect(fit.dataUsage).toBeDefined();
  });
});
