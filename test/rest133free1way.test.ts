// 1.33.0: free1way against R (experiments/rest133-free1way-options.json, -explore.json, -mu.json, rest133-log.md 6;
// Decisions 19-23). Coefficients, log-likelihood, covariance and the four statistics; the classical equivalences.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { free1way, free1wayConfint, free1waySummary, type Free1wayResult, type Free1wayTest } from "../src/htest/free1way.js";

const load = (f: string): any => JSON.parse(readFileSync(new URL(`../experiments/${f}.json`, import.meta.url), "utf8"));
const O = load("rest133-free1way-options"), X = load("rest133-free1way-explore");
const v = [1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1, 2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5], g = [..."aaaaaaaabbbbbbb"];
const rel = (a: number, b: number, tol: number, what: string): void => expect(Math.abs(a - b) / Math.max(1, Math.abs(b)), `${what}: ${a} vs ${b}`).toBeLessThan(tol);
const check = (f: Free1wayResult, e: any, what: string, tol = 1e-6): void => {
  [e.coef].flat().forEach((c: number, i: number) => rel(f.coefficients[i]!, c, tol, `${what} coef`));
  rel(f.logLik, e.logLik, 1e-8, `${what} logLik`);
  [e.vcov].flat().forEach((c: number, i: number) => rel(f.vcov.flat()[i]!, c, tol, `${what} vcov`));
  for (const t of ["Permutation", "Wald", "LRT", "Rao"] as Free1wayTest[]) {
    if (typeof e[t] !== "object") continue;
    const s = free1waySummary(f, { test: t }).test!;
    rel(s.statistic, [e[t].statistic].flat()[0], tol, `${what} ${t}`);
    rel(s.pValue, e[t]["p.value"], tol, `${what} ${t} p`);
  }
};

describe("free1way", () => {
  it("two samples, four links", () => {
    for (const link of ["logit", "probit", "cloglog", "loglog"] as const) check(free1way(v, g, { link }), O[`two_${link}`], link);
  });
  it("ties, binary, three groups, weights", () => {
    check(free1way([1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 1, 2, 2, 3, 3, 3], [..."aaaaaaaaaabbbbbb"]), O.ties, "ties");
    check(free1way([0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 1, 0, 1], [..."aaaaaaaabbbbbbbb"]), O.binary, "binary");
    check(free1way([2.1, 3.3, 1.8, 4.4, 5.1, 6.2, 5.9, 7.7, 8.1, 3.9, 4.6, 6.8], [..."aaaabbbbcccc"]), O.k3, "k3");
    const w = Array.from({ length: 15 }, (_, i) => [1, 2, 1, 3][i % 4]!);
    check(free1way(v, g, { weights: w }), O.weights, "weights");
    // fractional weights work (R fails: Decisions 20)
    rel(free1way(v, g, { weights: w.map((t) => t / 2) }).coefficients[0]!, O.weights.coef, 1e-6, "fractional");
    expect(() => free1way(v, g, { weights: [-1, ...w.slice(1)] })).toThrow("weights must be non-negative");
  });
  it("blocks: Mantel-Haenszel (UCBAdmissions) and McNemar", () => {
    const ucb = [[512, 313, 89, 19], [353, 207, 17, 8], [120, 205, 202, 391], [138, 279, 131, 244], [53, 138, 94, 299], [22, 351, 24, 317]];
    const y: number[] = [], grp: number[] = [], blk: number[] = [], wt: number[] = [];
    ucb.forEach((r, b) => [[1, 1], [2, 1], [1, 2], [2, 2]].forEach(([adm, sex], q) => { y.push(adm!); grp.push(sex!); blk.push(b); wt.push(r[q]!); }));
    check(free1way(y, grp, { blocks: blk, weights: wt }), O.mh, "MH", 1e-5);
    const perf = [794, 86, 150, 570];
    const py: number[] = [], pg: number[] = [], pb: number[] = [];
    let id = 0;
    [[1, 1], [2, 1], [1, 2], [2, 2]].forEach(([first, second], q) => { for (let t = 0; t < perf[q]!; t++) { py.push(first!, second!); pg.push(1, 2); pb.push(id, id); id++; } });
    const mc = free1way(py, pg, { blocks: pb });
    rel(free1waySummary(mc, { test: "Permutation" }).test!.statistic, O.mcnemar.Permutation.statistic, 1e-6, "McNemar");
    rel(mc.coefficients[0]!, O.mcnemar.coef, 1e-5, "McNemar coef");
  });
  it("censored responses (no ties; a tie of an event and a censoring: Decisions 23)", () => {
    const lt = [5, 8, 12, 3, 9, 15, 7, 4, 11, 6, 14, 10], ls = [1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1].map(Boolean), lg = [..."aaaaaabbbbbb"];
    for (const link of ["logit", "cloglog", "probit", "loglog"] as const) check(free1way(lt, lg, { event: ls, link }), O[`surv_${link}`], `surv ${link}`, 1e-5);
    const tie = free1way([1, 2, 2, 3, 3, 4, 2, 2, 3, 5, 5, 6], lg, { event: [1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1].map(Boolean), link: "cloglog" });
    rel(tie.coefficients[0]!, O.surv_ties_censor.coef, 1e-5, "ties coef");
    rel(tie.logLik, O.surv_ties_censor.logLik, 1e-8, "ties logLik");
  });
  it("alternatives, mu, exact, intervals, PI and OVL", () => {
    const f = free1way(v, g);
    rel(free1waySummary(f, { test: "Permutation", alternative: "less" }).test!.pValue, O.alt_less.p, 1e-8, "less");
    rel(free1waySummary(f, { test: "Wald", alternative: "less" }).test!.statistic, O.alt_wald_less.stat, 1e-6, "Wald Z");
    const m = free1way(v, g, { mu: 0.5 });
    rel(m.coefficients[0]!, O.mu.coef, 1e-6, "mu coef");
    rel(m.logLik, O.mu.logLik, 1e-8, "mu logLik");
    rel(free1waySummary(m, { test: "LRT" }).test!.statistic, O.mu.LRT.statistic, 1e-6, "mu LRT");
    rel(free1waySummary(m, { test: "Rao" }).test!.statistic, O.mu.Rao.statistic, 1e-6, "mu Rao");
    rel(free1waySummary(free1way(v, g, { exact: true }), { test: "Permutation" }).test!.pValue, O.exact.Permutation["p.value"], 1e-10, "exact");
    const ci = free1wayConfint(f, { test: "Wald" });
    rel(ci[0]![0]!, X.two_confint_what_wald[0][0], 1e-6, "Wald lo");
    rel(ci[0]![1]!, X.two_confint_what_wald[0][1], 1e-6, "Wald hi");
    const pi = free1wayConfint(f, { test: "Wald", what: "PI" });
    rel(pi[0]![0]!, X.two_confint_what_wald[1][0], 1e-6, "PI lo");
    const ovl = free1wayConfint(f, { test: "Wald", what: "OVL" });
    rel(ovl[0]![0]!, X.two_confint_what_wald[3][0], 1e-6, "OVL lo");
    expect(ovl[0]![1]).toBe(1);
    expect(() => free1wayConfint(free1way([2.1, 3.3, 1.8, 4.4, 5.1, 6.2, 5.9, 7.7, 8.1, 3.9, 4.6, 6.8], [..."aaaabbbbcccc"]))).toThrow("permutation confidence intervals only available for 2-sample comparisons");
  });
  it("errors and separation (Decisions 19, 22)", () => {
    expect(() => free1way([1, 2, 3], ["a", "a", "a"])).toThrow("at least two groups needed");
    expect(() => free1way([1, 1, 1, 1], ["a", "a", "b", "b"])).toThrow("at least two response categories required");
    expect(() => free1way([1, Infinity, 3, 4], ["a", "a", "b", "b"])).toThrow("infinite values in the response");
    const sep = free1way([1, 2, 3, 10, 11, 12], [..."aaabbb"]);
    expect(sep.warnings).toContain("the estimate is not finite (the groups are separated)");
  });
});
