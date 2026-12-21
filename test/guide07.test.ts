// The examples of the analysis guide's seventh chapter (docs/guide/07-influence-tables-components.md and its Japanese
// version, 1.29.0) against R (test/fixtures/guide07.json from oracle/guide07.R): every number the chapter shows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { glm, glmInfluenceMeasures, glmRstudent, ksTest, lm, lmInfluence, lmDfbeta, lmInfluenceMeasures } from "../src/entries/tests.js";
import { addmargins, cov, ftable, marginTable, propTable, xtabs } from "../src/entries/descriptive.js";
import { cov2cor, covWt, mahalanobis, princomp, princompSummary, promax, varimax } from "../src/entries/multivariate.js";
import { pbirthday, psmirnov, qbirthday, qchisq, qsmirnov, rWishart, setSeed } from "../src/entries/distributions.js";

const r = JSON.parse(readFileSync(new URL("./fixtures/guide07.json", import.meta.url), "utf8")) as Record<string, any>;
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
/** The rows of a matrix with each column's sign made that of R's (princomp's signs are fixed differently, Choice 4) */
const signLike = (a: number[][], b: number[][]): number[][] => {
  const s = a[0]!.map((_, j) => {
    let k = 0;
    for (let i = 0; i < a.length; i++) if (Math.abs(b[i]![j]!) > Math.abs(b[k]![j]!)) k = i;
    return Math.sign(a[k]![j]!) === Math.sign(b[k]![j]!) ? 1 : -1;
  });
  return a.map((row) => row.map((v, j) => v * s[j]!));
};
/** A table's counts (first dimension fastest) as R's nested rows of a matrix */
const rowsOf = (counts: number[], nr: number, nc: number): number[][] =>
  Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => counts[i + j * nr]!));

describe("analysis guide 7: influence, tables, components and two distributions", () => {
  it("1. influence of a linear model (LifeCycleSavings)", () => {
    const fit = lm("sr ~ pop15 + pop75 + dpi + ddpi", r.lcs);
    const im = lmInfluenceMeasures(fit);
    expect(im.names).toEqual(["(Intercept)", "pop15", "pop75", "dpi", "ddpi"]);
    const got = im.dfbetas.map((row, i) => [...row, im.dffit[i]!, im.covRatio[i]!, im.cookD[i]!, im.hat[i]!]);
    close(got.flat(), r.im.infmat, 1e-11);
    const flags = im.dfbetas.map((_, i) => [...im.isInfluential.dfbetas[i]!, im.isInfluential.dffit[i], im.isInfluential.covRatio[i], im.isInfluential.cookD[i], im.isInfluential.hat[i]]);
    expect(flags).toEqual((r.im.isinf as number[][]).map((row) => row.map((v) => v === 1)));
    const flagged = flags.flatMap((row, i) => (row.some(Boolean) ? [i] : []));
    expect(flagged).toEqual(r.im.flagged);
    expect(flagged.map((i) => r.lcs.country[i])).toEqual(["Chile", "United States", "Zambia", "Libya"]);
    close(lmInfluence(fit).sigma, r.lmInf.sigma, 1e-12);
    close(lmDfbeta(fit).flat(), r.lmInf.dfbeta, 1e-11);
  });
  it("2. influence of a generalized linear model (Dobson's counts)", () => {
    const g = glm("counts ~ outcome + treatment", r.dobson, { family: "poisson" });
    const im = glmInfluenceMeasures(g);
    const got = im.dfbetas.map((row, i) => [...row, im.dffit[i]!, im.covRatio[i]!, im.cookD[i]!, im.hat[i]!]);
    // R's glm stops at a relative change of the deviance of 1e-8: its coefficients carry an error near 1e-8
    close(got.flat(), r.gim.infmat, 1e-6, 1e-6);
    const flags = im.dfbetas.map((_, i) => [...im.isInfluential.dfbetas[i]!, im.isInfluential.dffit[i], im.isInfluential.covRatio[i], im.isInfluential.cookD[i], im.isInfluential.hat[i]]);
    expect(flags).toEqual((r.gim.isinf as number[][]).map((row) => row.map((v) => v === 1)));
    close(glmRstudent(g), r.grstudent, 1e-7);
  });
  it("3. contingency tables (UCBAdmissions, warpbreaks)", () => {
    const t3 = xtabs("Freq ~ Admit + Gender + Dept", r.ucb, { levels: { Gender: ["Male", "Female"] } });
    expect(t3.dim).toEqual(r.t3.dim);
    expect(t3.levels).toEqual(r.t3.levels);
    const ga = marginTable(t3, ["Gender", "Admit"]);
    expect(rowsOf(ga.counts, 2, 2)).toEqual(r.ga);
    expect(rowsOf(addmargins(ga).counts, 3, 3)).toEqual(r.gaMargins);
    close(rowsOf(propTable(ga, 1).counts, 2, 2).flat(), r.gaProp, 1e-15);
    // R's 2 x 2 x 6 array as nested [Admit][Gender][Dept]
    const dp = propTable(t3, ["Gender", "Dept"]).counts;
    const nested = [0, 1].map((a) => [0, 1].map((g) => Array.from({ length: 6 }, (_, d) => dp[a + 2 * g + 4 * d]!)));
    close(nested.flat(2), r.deptProp, 1e-15);
    const tension = { levels: { tension: ["L", "M", "H"] } };
    expect(ftable(t3, { rowVars: ["Dept", "Gender"] }).values).toEqual(r.ft);
    expect(rowsOf(xtabs("~ wool + tension", r.wb, tension).counts, 2, 3)).toEqual(r.wbCount);
    expect(rowsOf(xtabs("breaks ~ wool + tension", r.wb, tension).counts, 2, 3)).toEqual(r.wbSum);
  });
  it("4. principal components, rotation and distance (USArrests)", () => {
    const x = r.ua.x as number[][];
    const pc = princomp(x, { cor: true });
    close(pc.sdev, r.pc.sdev, 1e-13);
    close(princompSummary(pc).proportion, r.pc.prop, 1e-13);
    close(signLike(pc.loadings, r.pc.loadings).flat(), r.pc.loadings, 1e-12);
    const L2 = pc.loadings.map((row) => [row[0]! * pc.sdev[0]!, row[1]! * pc.sdev[1]!]);
    close(signLike(L2, r.L2).flat(), r.L2, 1e-12);
    close(signLike(varimax(L2).loadings, r.varimax).flat(), r.varimax, 1e-10);
    close(signLike(promax(L2).loadings, r.promax).flat(), r.promax, 1e-10);
    const center = x[0]!.map((_, j) => x.reduce((a, row) => a + row[j]!, 0) / x.length);
    const md = mahalanobis(x, center, cov(x) as number[][]);
    close(md, r.md, 1e-12);
    const top = md.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, i]) => i);
    expect(top).toEqual(r.mdTop);
    close([qchisq(0.975, 4) as number], [r.mdCut], 1e-14);
    const sub = x.map((row) => [row[0]!, row[1]!, row[3]!]);
    const cw = covWt(sub, { wt: x.map((row) => row[2]!), cor: true });
    close(cw.cov.flat(), r.covwt.cov, 1e-13);
    close(cw.cor!.flat(), r.covwt.cor, 1e-13);
    close(cw.center as number[], r.covwt.center, 1e-14);
    close(cov2cor(cw.cov).flat(), r.cov2cor, 1e-13);
  });
  it("5. two distributions (Smirnov, birthday) and Wishart draws", () => {
    const { x, y } = r.ks;
    const k = ksTest(x, y, { exact: true });
    close([k.statistic, k.pValue], r.ksTest, 1e-13);
    close([psmirnov(r.ksTest[0], [6, 8], { z: [...x, ...y], lowerTail: false })], [r.psmirnov], 1e-13);
    close([psmirnov(r.ksTest[0], [6, 8], { lowerTail: false })], [r.psmirnovNoTies], 1e-13);
    expect(qsmirnov(0.95, [6, 8])).toBeCloseTo(r.qsmirnov, 14);
    close([pbirthday(23), qbirthday(0.5), pbirthday(23, { coincident: 3 }), qbirthday(0.5, { coincident: 3 })], r.birthday, 1e-13);
    setSeed(1);
    const w = rWishart(2, 5, [[1, 0.5], [0.5, 2]]);
    close(w.flat(2), r.wishart, 1e-13);
  });
});
