// The ROC fixes of 1.44.3, fourth part (W1-W6 of experiments/review1443-tests4.md) against R 4.6.2 (pROC, timeROC):
// experiments/review1443-tests4-fix1.R with its output (.txt).
import { describe, expect, it } from "vitest";
import {
  auc, ciAuc, ciCoords, coords, covRoc, diagnosticTests, multiclassRoc, powerRocTest, roc, rocTest, smoothRoc, tTest, timeROC,
  timeROCAucDiff, timeROCCompare, timeROCConfint, type TimeROCSingleResult,
} from "../src/entries/tests.js";
import { setSeed } from "../src/index.js";

const close = (got: readonly number[], want: readonly number[], tol: number): void => {
  expect(got.length).toBe(want.length);
  got.forEach((x, i) => expect(Math.abs(x - want[i]!)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(want[i]!))));
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const [nul, und] = [null, undefined] as any[];

describe("1.44.3 W1 two curves of one response with predictors missing at different rows", () => {
  const y = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1];
  const p1 = [NaN, 2.1, 1.5, 3.2, 0.7, 4.1, 2.8, 3.9, 5.2, 1.9, 2.2, 4.4];
  const p2 = [1.1, NaN, 2.5, 1.2, 2.7, 3.1, 4.8, 2.9, 4.2, 3.9, 1.2, 2.4];
  const r1 = roc(y, p1);
  const r2 = roc(y, p2);

  it("W1 the paired DeLong test rebuilds both curves on the common rows (R's roc.test)", () => {
    const t = rocTest(r1, r2);
    expect(t.method).toBe("DeLong's test for two correlated ROC curves");
    close([t.statistic, t.pValue, ...t.estimate, ...t.confInt!], [
      -0.225876975726313, 0.821297105776079, 0.875, 0.916666666666667, -0.403213768844327, 0.319880435510994,
    ], 1e-12);
    expect([t.roc1.controls.length, t.roc1.cases.length]).toEqual([4, 6]);
  });

  it("W1 the paired bootstrap and Venkatraman's test pair the same rows", () => {
    setSeed(1);
    const b = rocTest(r1, r2, { method: "bootstrap", bootN: 200 });
    expect(b.method).toBe("Bootstrap test for two correlated ROC curves");
    close([b.statistic, b.pValue], [-0.268210224640369, 0.788537505118905], 1e-10);
    setSeed(1);
    const v = rocTest(r1, r2, { method: "venkatraman", bootN: 200 });
    expect(v.method).toBe("Venkatraman's test for two paired ROC curves");
    close([v.statistic, v.pValue], [2, 0.88], 1e-12);
  });

  it("W1 covRoc and powerRocTest(roc1, roc2) use the curves on the common rows (D1352; R's cov and power take them as they are)", () => {
    // R: cov(r1, r2) -0.004 (as they are), cov on the common rows -0.00555555555555555
    close([covRoc(r1, r2).value], [-0.00555555555555555], 1e-12);
    // R: power.roc.test on the common rows 0.0316624525830213 (as they are: 0.0351087)
    close([powerRocTest(r1, r2).power], [0.0316624525830213], 1e-10);
  });

  it("W1 curves of different responses that are equal after the removals stay paired as they are (R)", () => {
    const q1 = [1.3, ...p1.slice(1), NaN];
    const q2 = [p2[0]!, 1.4, ...p2.slice(2), NaN];
    const t = rocTest(roc([...y, 0], q1), roc([...y, 1], q2));
    expect(t.method).toBe("DeLong's test for two correlated ROC curves");
    close([t.statistic, t.pValue, ...t.estimate], [-0.40160966445125, 0.68797131618064, 0.888888888888889, 0.944444444444444], 1e-12);
  });
});

describe("1.44.3 multiclassRoc with scores per class: missing scores", () => {
  const y = ["a", "a", "b", "b", "c", "c", "a", "b", "c"];
  const cols = {
    a: [0.8, 0.7, 0.2, 0.1, 0.1, 0.2, 0.5, 0.3, 0.2], b: [0.1, 0.2, 0.6, 0.7, 0.3, 0.2, 0.3, 0.5, 0.3],
    c: [0.1, 0.1, 0.2, 0.2, 0.6, 0.6, 0.2, 0.2, 0.15],
  };

  it("W2 a null score is a missing value, not 0", () => {
    // R: a[2] <- NA gives 0.925925925925926
    const a = [0.8, nul, ...cols.a.slice(2)];
    close([multiclassRoc(y, { ...cols, a }).auc], [0.925925925925926], 1e-12);
    expect(multiclassRoc(y, { ...cols, a }).auc).toBe(multiclassRoc(y, { ...cols, a: [0.8, NaN, ...cols.a.slice(2)] }).auc);
  });

  it("W3 a missing score drops its row only from the curves of its column (pROC)", () => {
    const y3 = ["a", "a", "b", "b", "c", "c", "a", "b", "c", "a", "b", "c"];
    const d = {
      a: [0.8, 0.7, 0.2, 0.1, 0.1, 0.2, 0.5, 0.3, 0.2, 0.25, 0.35, 0.1], b: [0.1, 0.2, 0.6, 0.7, 0.3, 0.2, 0.3, 0.5, 0.3, 0.4, 0.3, 0.5],
      c: [0.1, 0.1, 0.2, 0.2, 0.6, 0.6, 0.2, 0.2, 0.15, 0.35, 0.35, 0.4],
    };
    const set = (v: number[], k: number): number[] => v.map((x, i) => (i === k ? NaN : x));
    close([multiclassRoc(y3, { ...d, a: set(d.a, 2) }).auc], [0.868055555555556], 1e-12);
    close([multiclassRoc(y3, { ...d, a: set(d.a, 0), c: set(d.c, 10) }).auc], [0.868055555555555], 1e-12);
  });
});

describe("1.44.3 W4 timeROCCompare and timeROCAucDiff need the same rows kept", () => {
  const tm = [5, 8, 3, 6, 6, 6, 7, 10, 2, 9, 11, 1];
  const st = [1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 0];
  const m1 = [3, 1, 4, NaN, 5, 9, 2, 6, 5, 3, 5, 8];
  const m2 = [2, 2, 5, 7, 1, NaN, 3, 4, 6, 1, 6, 7];
  const opts = { times: [5, 8], iid: true };

  it("W4 markers missing at different rows of equal (time, delta) are an error (R pairs different subjects silently)", () => {
    const f1 = timeROC(tm, st, m1, opts);
    const f2 = timeROC(tm, st, m2, opts);
    expect(() => timeROCCompare(f1, f2)).toThrow(/dropped different subjects/);
    expect(() => timeROCAucDiff(f1, f2)).toThrow(/dropped different subjects/);
    // on the common rows, as R's compare of fits on them: 0.110697812284333 0.567269435267108
    const k = tm.map((_, i) => i).filter((i) => !Number.isNaN(m1[i]!) && !Number.isNaN(m2[i]!));
    const g1 = timeROC(k.map((i) => tm[i]!), k.map((i) => st[i]!), k.map((i) => m1[i]!), opts);
    const g2 = timeROC(k.map((i) => tm[i]!), k.map((i) => st[i]!), k.map((i) => m2[i]!), opts);
    const c = timeROCCompare(g1, g2) as { auc: { pValues: number[] } };
    close(c.auc.pValues, [0.110697812284333, 0.567269435267108], 1e-9);
    // the same rows missing in both: compared
    const m3 = m2.map((v, i) => (i === 3 ? NaN : i === 5 ? 4 : v));
    expect(() => timeROCCompare(f1, timeROC(tm, st, m3, opts))).not.toThrow();
  });
});

describe("1.44.3 W5 number, logical and string options given as null are errors, not the defaults", () => {
  const y = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1];
  const p = [1, 2, 4, 3, 5, 2.5, 3.5, 6, 5.5, 7, 4.5, 8];
  const r = roc(y, p);
  const rr = roc(y, [2, 1, 4, 3.3, 5, 2.2, 3.1, 6, 5.6, 7, 4.4, 8.1]);
  const tm = [5, 8, 3, 6, 6, 6, 7, 10, 2, 9, 11, 1];
  const st = [1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 0];
  const mk = [3, 1, 4, 2, 5, 9, 2, 6, 5, 3, 5, 8];

  it("W5 roc, auc, ciAuc, rocTest, coords, ciCoords, smoothRoc, multiclassRoc, diagnosticTests", () => {
    expect(() => roc(y, [NaN, ...p.slice(1)], { naRm: nul })).toThrow(/'naRm' is null/);
    expect(() => roc({ controls: [1, 2, NaN], cases: [3, 4] }, { naRm: nul })).toThrow(/'naRm' is null/);
    expect(() => auc(r, { partialAuc: [1, 0.8], correct: nul })).toThrow(/'correct' is null/);
    expect(() => ciAuc(r, { method: "delong", confLevel: nul })).toThrow(/confLevel/);
    expect(() => ciAuc(r, { method: "bootstrap", bootN: nul })).toThrow(/bootN/);
    expect(() => ciAuc(r, { method: "bootstrap", bootN: 20, bootStratified: nul })).toThrow(/'bootStratified' is null/);
    expect(() => rocTest(r, rr, { confLevel: nul })).toThrow(/confLevel/);
    expect(() => rocTest(r, rr, { method: "bootstrap", bootN: nul })).toThrow(/bootN/);
    expect(() => rocTest(r, rr, { method: "bootstrap", bootN: 20, bootStratified: nul })).toThrow(/'bootStratified' is null/);
    expect(() => coords(r, "best", { bestWeights: nul })).toThrow(/best.weights/);
    expect(() => ciCoords(r, 3, { bootN: 20, bootStratified: nul })).toThrow(/'bootStratified' is null/);
    expect(() => ciCoords(r, 3, { confLevel: nul })).toThrow(/confLevel/);
    expect(() => smoothRoc(r, { n: nul })).toThrow(/'n'/);
    expect(() => smoothRoc(r, { method: "density", adjust: nul })).toThrow(/'adjust'/);
    expect(() => smoothRoc(r, { method: "density", bw: nul })).toThrow(/'bw'/);
    expect(() => multiclassRoc(["a", "a", "b", "b"], [1, 2, 3, 4], { direction: nul })).toThrow(/'direction' is null/);
    expect(() => diagnosticTests([[10, 3], [2, 15]], { confLevel: nul })).toThrow(/conf.level/);
    expect(() => powerRocTest({ auc: 0.8, ncases: 20, kappa: nul })).toThrow(/kappa/);
    expect(() => powerRocTest(r, rr, { kappa: nul })).toThrow(/kappa/);
    // undefined is still the default
    expect(auc(r, { partialAuc: [1, 0.8], correct: und }).auc).toBe(auc(r, { partialAuc: [1, 0.8] }).auc);
    expect(ciAuc(r, { method: "delong", confLevel: und }).confLevel).toBe(0.95);
    expect(smoothRoc(r, { n: und }).sensitivities.length).toBe(smoothRoc(r).sensitivities.length);
  });

  it("W5 timeROC, seSpPPVNPV-like options, timeROCConfint, timeROCCompare, survivalROC", async () => {
    expect(() => timeROC(tm, st, mk, { times: [5], iid: nul })).toThrow(/'iid' is null/);
    expect(() => timeROC(tm, st, mk, { times: [5], roc: nul })).toThrow(/'roc' is null/);
    expect(() => timeROC(tm, st, mk, { times: [5], cause: nul })).toThrow(/cause/);
    expect(() => timeROC(tm, st, mk, { times: [5], weighting: nul })).toThrow(/'weighting' is null/);
    const f = timeROC(tm, st, mk, { times: [5, 8], iid: true }) as TimeROCSingleResult;
    expect(() => timeROCConfint(f, { level: nul })).toThrow(/level/);
    expect(() => timeROCConfint(f, { nSim: nul })).toThrow(/nSim/);
    expect(() => timeROCCompare(f, f, { adjusted: nul })).toThrow(/'adjusted' is null/);
    expect(() => timeROCAucDiff(f, f, { level: nul })).toThrow(/level/);
    expect(() => timeROCAucDiff(f, f, { fp: nul })).toThrow(/fp/);
    const { seSpPPVNPV, survivalROC, timeROCAucCurve } = await import("../src/entries/tests.js");
    expect(() => timeROCAucCurve(f, { level: nul })).toThrow(/level/);
    expect(() => seSpPPVNPV(3, tm, st, mk, { times: [5], iid: nul })).toThrow(/'iid' is null/);
    expect(() => survivalROC(tm, st, mk, { predictTime: 5, method: nul })).toThrow(/'method' is null/);
    expect(timeROCConfint(f, { level: und }).level).toBe(0.95);
  });
});

describe("1.44.3 W6 a string option given as null names the option (matchChoice, matchAlternative)", () => {
  const y = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1];
  const r = roc(y, [1, 2, 4, 3, 5, 2.5, 3.5, 6, 5.5, 7, 4.5, 8]);
  const rr = roc(y, [2, 1, 4, 3.3, 5, 2.2, 3.1, 6, 5.6, 7, 4.4, 8.1]);

  it("W6 focus, alternative, bestMethod, method: an error that names the option, not a TypeError", () => {
    const cases: [() => unknown, string][] = [
      [() => auc(r, { partialAuc: [1, 0.8], focus: nul }), "focus"],
      [() => rocTest(r, rr, { alternative: nul }), "alternative"],
      [() => rocTest(r, rr, { method: nul }), "method"],
      [() => coords(r, "best", { bestMethod: nul }), "bestMethod"],
      [() => ciAuc(r, { method: nul }), "method"],
      [() => smoothRoc(r, { method: nul }), "method"],
      [() => ciCoords(r, 3, { bestPolicy: nul }), "bestPolicy"],
      [() => diagnosticTests([[10, 3], [2, 15]], { method: nul }), "method"],
      [() => powerRocTest({ auc: 0.8, ncases: 20, alternative: nul }), "alternative"],
      [() => tTest([1, 2, 3, 4], { alternative: nul }), "alternative"],
    ];
    for (const [f, name] of cases) {
      expect(f).toThrow(RangeError);
      expect(f).toThrow(`'arg' must be NULL or a character vector: '${name}' is null`);
    }
    // undefined is the default; an unknown value keeps its error
    expect(rocTest(r, rr, { alternative: und }).alternative).toBe("two.sided");
    expect(() => rocTest(r, rr, { alternative: "x" })).toThrow(/invalid alternative/);
    expect(() => coords(r, "best", { bestMethod: "x" })).toThrow(/'arg' should be one of/);
  });
});
