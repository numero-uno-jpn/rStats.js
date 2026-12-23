// The examples of the analysis guide's sixth chapter (docs/guide/06-posthoc-agreement-diagnosis.md and its Japanese
// version, 1.28.0) against R (test/fixtures/guide06.json from oracle/guide06.R): every number the chapter shows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  blandAltman, ciAuc, covRoc, frdAllPairsConoverTest, frdAllPairsNemenyiTest, friedmanTest, kendallW, kruskalTest,
  kwAllPairsConoverTest, kwAllPairsDunnTest, kwAllPairsNemenyiTest, kwManyOneConoverTest, powerRocTest, roc, rocTest,
  scheffePostHoc, scheffeTest, shirleyWilliamsTest, varRoc, williamsTest,
} from "../src/entries/tests.js";
import { ewma, qcc, qccGroups } from "../src/entries/descriptive.js";
import { setSeed } from "../src/entries/distributions.js";
import { pRocVar } from "./helpers/procObuchowski.js";

const r = JSON.parse(readFileSync(new URL("./fixtures/guide06.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : Number(v));
const flatR = (m: unknown): number[] => ([] as unknown[]).concat(m as unknown[]).flat(3).map(num);
/** |a - b| / max(floor, |b|) for every pair (NaN pairs equal) */
const close = (a: readonly number[], b: readonly unknown[], tol: number, floor = 1e-300): void => {
  const e = flatR(b);
  expect(a.length).toBe(e.length);
  a.forEach((v, i) => {
    if (Number.isNaN(v) && Number.isNaN(e[i]!)) return;
    expect(Math.abs(v - e[i]!) / Math.max(floor, Math.abs(e[i]!)), `[${i}] ${v} vs ${e[i]}`).toBeLessThan(tol);
  });
};

describe("analysis guide 6: post-hoc tests, agreement and diagnostic accuracy", () => {
  it("1. Kruskal-Wallis and the comparisons of all pairs (InsectSprays)", () => {
    const { count, spray } = r.ins;
    const k = kruskalTest(count, spray);
    close([k.statistic, k.pValue], [r.kw.stat, r.kw.p], 1e-12);
    // single-step: R's ptukey (8 digits; 0 for the smallest), absolute 1e-7
    close(kwAllPairsConoverTest(count, spray).pValue.flat(), r.conover, 1e-7, 1);
    close(kwAllPairsConoverTest(count, spray, { pAdjustMethod: "holm" }).pValue.flat(), r.conoverHolm, 1e-10);
    close(kwAllPairsNemenyiTest(count, spray).pValue.flat(), r.nemenyi, 1e-7, 1);
    close(kwAllPairsDunnTest(count, spray, { pAdjustMethod: "holm" }).pValue.flat(), r.dunn, 1e-10);
    close(kwManyOneConoverTest(count, spray, { pAdjustMethod: "holm" }).pValue.flat(), r.conoverMO, 1e-10);
  });
  it("2. Friedman and the comparisons in blocks (RoundingTimes)", () => {
    const f = friedmanTest(r.rt);
    close([f.statistic, f.pValue], [r.fr.stat, r.fr.p], 1e-12);
    close(frdAllPairsConoverTest(r.rt, { pAdjustMethod: "holm" }).pValue.flat(), r.frdConover, 1e-12);
    close(frdAllPairsNemenyiTest(r.rt).pValue.flat(), r.frdNemenyi, 1e-8, 1);
  });
  it("3. dose and response (Williams, Shirley-Williams)", () => {
    const g = ["0", "0", "0", "0", "0", "I", "I", "I", "I", "I", "II", "II", "II", "II", "II"];
    const w = williamsTest(r.dose.x, g);
    close([...w.statistic, ...w.critValue!], [...r.williams.stat, ...r.williams.crit], 1e-14);
    const s = shirleyWilliamsTest(r.dose.x, g, { alternative: "greater" });
    close([...s.statistic, ...s.critValue!], [...r.shirley.stat, ...r.shirley.crit], 1e-14);
  });
  it("4. Scheffé (PlantGrowth)", () => {
    const { weight, group } = r.pg;
    close(scheffeTest(weight, group).pValue.flat(), r.scheffe, 1e-12);
    const c = scheffePostHoc(weight, group, { contrasts: [[1, 0], [-0.5, 1], [-0.5, -1]] });
    expect(c.names).toEqual(r.scheffeCon.names);
    close([...c.diff, ...c.lower, ...c.upper, ...c.pValue], [0, 1, 2, 3].flatMap((j) => r.scheffeCon.v.map((row: number[]) => row[j])), 1e-12);
  });
  it("5. agreement (Kendall's W, Bland-Altman)", () => {
    const k = kendallW(r.anxiety, { correct: true });
    close([k.value, k.statistic, k.pValue], r.kendall, 1e-13);
    const b = blandAltman(r.ba.a, r.ba.b);
    close([b.lowerLimit, b.meanDiff, b.upperLimit, ...b.lowerLimitConfInt, ...b.meanDiffConfInt, ...b.upperLimitConfInt], r.baStats, 1e-13);
  });
  it("6. diagnostic accuracy (aSAH)", () => {
    const { outcome, s100b, ndka } = r.asah;
    const r1 = roc(outcome, s100b), r2 = roc(outcome, ndka);
    close([r1.auc, r2.auc], r.roc.auc, 1e-14);
    const c = ciAuc(r1);
    close([c.confInt[0], c.estimate, c.confInt[1]], r.roc.ci1, 1e-12);
    const t = rocTest(r1, r2);
    close([t.statistic, t.pValue], r.rocTest, 1e-11);
    setSeed(1);
    const cp = ciAuc(r1, { partialAuc: [1, 0.9], correct: true, bootN: 500 });
    close([cp.estimate, cp.confInt[0], cp.median!, cp.confInt[1]], r.pauc, 1e-12);
    setSeed(2);
    const ts = rocTest(r1, r2, { method: "specificity", specificity: 0.9, bootN: 500 });
    close([ts.statistic, ts.pValue], r.spTest, 1e-11);
    // recorded difference (1.49.2, U3): pROC's Obuchowski variance exchanges the standard deviations of its A and B
    close([varRoc(r1).value, pRocVar(r1), covRoc(r1, r2).value], r.var, 1e-12);
    close([powerRocTest(r1, r2, { power: 0.8 }).ncases, powerRocTest({ auc: 0.75, power: 0.9 }).ncases, powerRocTest(r1).power], r.power, 1e-11);
  });
  it("7. control charts (pistonrings)", () => {
    const g = qccGroups(r.piston.diameter, r.piston.sample).groups;
    const q = qcc(g.slice(0, 25), { type: "xbar", newdata: g.slice(25) });
    close([q.center as number, q.stdDev as number, q.limits.lcl[0]!, q.limits.ucl[0]!], [r.qcc.center, r.qcc.std, ...r.qcc.limits], 1e-12);
    expect(q.violations.beyondLimits).toEqual(r.qcc.beyond);
    expect(q.violations.violatingRuns).toEqual([r.qcc.runs].flat());
    const e = ewma(g.slice(0, 25), { newdata: g.slice(25) });
    expect(e.violations).toEqual(r.ewma.viol);
    close([e.y[e.y.length - 1]!], [r.ewma.last], 1e-12);
  });
});
