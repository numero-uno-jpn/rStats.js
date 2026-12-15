// 1.45.1: the candidate faults of the category-order audit (briefs/levels/order-audit.md), checked against R first
// (experiments/levels/06-order.txt, 07-order-more.txt, 08-order-check.txt; R 4.6.2 with MASS, e1071, glmnet, qcc,
// metafor, emmeans, clinfun, PMCMRplus, DescTools in the oracle image).
import { describe, expect, it } from "vitest";
import { jonckheereTest, lm, qccGroups, rmaMv } from "../src/index.js";
import { lda, ldaPredict, naiveBayes, naiveBayesPredict } from "../src/entries/multivariate.js";
import { cvGlmnet, glmnet, loglm } from "../src/entries/regression.js";
import { contrast, emmeans, emmSummary } from "../src/entries/emmeans.js";

const close = (a: readonly number[], e: readonly number[], tol: number): void => {
  expect(a.length).toBe(e.length);
  a.forEach((v, i) => expect(Math.abs(v - e[i]!) / Math.max(1, Math.abs(e[i]!)), `element ${i}`).toBeLessThanOrEqual(tol));
};
const x1 = [1.2, 2.3, 3.1, 0.8, 2.9, 4.2, 5.1, 3.8, 6.0, 5.5, 7.1, 6.4, 2.2, 3.3, 4.9];
const x2 = [0.5, 1.9, 2.2, 1.1, 0.7, 3.0, 2.5, 1.4, 3.9, 2.8, 2.0, 4.4, 1.6, 2.4, 3.1];
const X = x1.map((v, i) => [v, x2[i]!]);

describe("1.45.1: category order, as R", () => {
  it("OR1: lda's groupLevels leaving out an observed class drops its rows (R: factor(g, levels =) and the formula)", () => {
    const g = x1.map((_, i) => ["a", "b", "c"][i % 3]!);
    // R's lda(g ~ x1 + x2) with g = factor(g, levels = c("a", "b")): N 10, svd 1.01693602110764, scaling
    // 0.672912109177052, -1.20438359154754 (the sign is free, D1205); before 1.45.1 N was 15 and the fit another
    const f = lda(X, g, { groupLevels: ["a", "b"] });
    expect(f.N).toBe(10);
    close(f.svd, [1.01693602110764], 1e-12);
    close(f.scaling.values.map((r) => Math.abs(r[0]!)), [0.672912109177052, 1.20438359154754], 1e-12);
    const keep = g.flatMap((v, i) => (v === "c" ? [] : [i]));
    const sub = lda(keep.map((i) => X[i]!), keep.map((i) => g[i]!));
    expect(f.scaling).toEqual(sub.scaling);
    expect(f.means).toEqual(sub.means);
    expect(() => lda(X, g, { groupLevels: ["a", "b"], naAction: "fail" })).toThrow("missing values in object");
    const d = { x1, x2, g };
    expect(lda("g ~ x1 + x2", d, { groupLevels: ["a", "b"] }).N).toBe(10);
    expect(lda("g ~ x1 + x2", d, { groupLevels: ["a", "b"] }).scaling).toEqual(sub.scaling);
  });

  it("OR2: naiveBayes orders numeric classes numerically (1, 2, 10), as e1071", () => {
    const yc = x1.map((_, i) => [1, 2, 10][i % 3]!);
    const f = naiveBayes(X, yc, { names: ["x1", "x2"] });
    expect(f.levels).toEqual(["1", "2", "10"]);
    const t = f.tables.x1!;
    if (t.kind !== "numeric") throw new Error("numeric table expected");
    close(t.mean, [2.96, 3.88, 4.92], 1e-12);
    close(t.sd, [2.200682, 1.882020, 1.340522], 1e-6);
    const raw = naiveBayesPredict(f, [[1, 1], [6, 3]], { type: "raw" });
    close(raw[0]!, [0.6244330, 0.37480011, 0.0007668726], 1e-6);
    close(raw[1]!, [0.1011793, 0.07804439, 0.8207762682], 1e-6);
    // strings keep the code-point order (R's factor of a character vector)
    expect(naiveBayes(X, yc.map(String), { names: ["x1", "x2"] }).levels).toEqual(["1", "10", "2"]);
  });

  it("OR3: glmnet's and cvGlmnet's multinomial classes of a numeric y in numeric order, as glmnet", () => {
    const yc = x1.map((_, i) => [1, 2, 10][i % 3]!);
    const X3 = x1.map((v, i) => [v, x2[i]!, [0.3, 1.2, 2.5, 0.9, 1.7, 2.2, 0.4, 1.1, 3.0, 0.6, 1.8, 2.9, 0.2, 1.5, 2.7][i]!]);
    const f = glmnet(X3, yc, { family: "multinomial", lambda: [0.05] });
    expect(f.model).toBeDefined();
    expect((f.model as { classes: string[] }).classes).toEqual(["1", "2", "10"]);
    // R: a0 3.95098175479959, 1.03514510088494, -4.98612685568453 (summing to 0; rStats.js's differ by about the same
    // constant, which leaves the probabilities alone) and class 1's third coefficient -2.93888279950799
    const a0 = f.a0.map((r) => r[0]!), m = (a0[0]! + a0[1]! + a0[2]!) / 3;
    close(a0.map((v) => v - m), [3.95098175479959, 1.03514510088494, -4.98612685568453], 0.02);
    close([f.beta["1"]![2]![0]!], [-2.93888279950799], 0.01);
    const foldid = yc.map((_, i) => (i % 3) + 1);
    const cv = cvGlmnet(X3, yc, { family: "multinomial", foldid, lambda: [0.2, 0.1] });
    expect(cv.fit.model).toBeDefined();
    expect((cv.fit.model as { classes: string[] }).classes).toEqual(["1", "2", "10"]);
  });

  it("OR4: contrast honours ref with trt.vs.ctrl1 and trt.vs.ctrlk, as emmeans (it was ignored)", () => {
    const trt = Array.from({ length: 16 }, (_, i) => ["A", "B", "C", "D"][Math.floor(i / 4)]!);
    const yy = [5.1, 4.8, 5.3, 5.0, 6.2, 6.0, 5.8, 6.4, 4.1, 4.5, 4.3, 4.0, 7.0, 6.6, 6.9, 7.2];
    const emm = emmeans(lm("yy ~ trt", { yy, trt }), "trt");
    const rows = (method: "trt.vs.ctrl1" | "trt.vs.ctrlk", o: Record<string, unknown>) => {
      const s = emmSummary(contrast(emm, method, o));
      return (s.data.contrast as string[]).map((c, i) => `${c} ${(s.data.estimate as number[])[i]!.toFixed(4)}`);
    };
    expect(rows("trt.vs.ctrl1", {})).toEqual(["B - A 1.0500", "C - A -0.8250", "D - A 1.8750"]);
    expect(rows("trt.vs.ctrl1", { ref: 3 })).toEqual(["A - C 0.8250", "B - C 1.8750", "D - C 2.7000"]);
    expect(rows("trt.vs.ctrl1", { ref: "C" })).toEqual(["A - C 0.8250", "B - C 1.8750", "D - C 2.7000"]);
    expect(rows("trt.vs.ctrlk", { ref: 1 })).toEqual(["B - A 1.0500", "C - A -0.8250", "D - A 1.8750"]);
    expect(rows("trt.vs.ctrlk", { ref: 2 })).toEqual(["A - B -1.0500", "C - B -1.8750", "D - B 0.8250"]);
    expect(rows("trt.vs.ctrl1", { ref: 3, exclude: [2] })).toEqual(["A - C 0.8250", "D - C 2.7000"]);
    expect(rows("trt.vs.ctrlk", { ref: 2, exclude: [1] })).toEqual(["C - B -1.8750", "D - B 0.8250"]);
    expect(rows("trt.vs.ctrlk", { exclude: [1] })).toEqual(["B - D -0.8250", "C - D -2.7000"]);
  });

  it("R1 (independent review): lda and loglm order numeric classes numerically (1, 2, 10), as R's factor", () => {
    // experiments/levels/09-lda-loglm-numeric.txt (R 4.6.2, MASS); before 1.45.1 both sorted them as text, 1, 10, 2
    const u = [1, 2, 3, 4, 5, 6, 7, 8, 9, 2, 5, 8, 1, 3, 9], v = [2, 1, 5, 3, 6, 4, 9, 7, 8, 2, 5, 9, 1, 2, 9];
    const g = [1, 2, 10, 1, 2, 10, 1, 2, 10, 1, 2, 10, 1, 2, 10];
    const f = lda(u.map((a, i) => [a, v[i]!]), g);
    expect(f.lev).toEqual(["1", "2", "10"]);
    expect(f.means.rows).toEqual(["1", "2", "10"]);
    close(f.means.values.flat(), [3, 3.4, 4.6, 4.2, 7, 7], 1e-12);
    expect(lda("y ~ u + v", { y: g, u, v }).lev).toEqual(["1", "2", "10"]);
    const p = ldaPredict(f, { newdata: u.slice(0, 3).map((a, i) => [a, v[i]!]) });
    expect(p.class).toEqual(["1", "2", "1"]);
    close(p.posterior.values.flat(), [0.7389021, 0.2161096, 0.04498826, 0.4472387, 0.46946, 0.08330136, 0.6795736, 0.1993253, 0.12110112], 1e-6);
    const m = loglm("n ~ a + b", { n: [5, 3, 4, 6, 2, 7], a: [1, 2, 10, 1, 2, 10], b: [1, 1, 1, 2, 2, 2] });
    expect(m.frequencies.levels).toEqual([["1", "2", "10"], ["1", "2"]]);
    close(m.fit, [4.888889, 2.222222, 4.888889, 6.111111, 2.777778, 6.111111], 1e-6);
    close([m.lrt], [0.7870062], 1e-6);
  });

  it("as R, unchanged: qccGroups sorts the sample IDs, rmaMv's AR takes a string inner variable's sorted levels", () => {
    // qcc.groups: S1, S10, S2 and 1, 2, 10 (06-order.txt)
    expect(qccGroups([1, 2, 3, 4, 5, 6, 7, 8, 9], ["S2", "S2", "S2", "S10", "S10", "S10", "S1", "S1", "S1"]).names).toEqual(["S1", "S10", "S2"]);
    expect(qccGroups([1, 2, 3, 4, 5, 6, 7, 8, 9], [2, 2, 2, 10, 10, 10, 1, 1, 1]).names).toEqual(["1", "2", "10"]);
    const st = Array.from({ length: 18 }, (_, i) => Math.floor(i / 3) + 1);
    const lab = st.map((_, i) => ["early", "mid", "late"][i % 3]!);
    const yi = [0.10, 0.25, 0.42, 0.05, 0.31, 0.38, 0.20, 0.22, 0.55, 0.12, 0.35, 0.30, 0.02, 0.18, 0.47, 0.15, 0.28, 0.40];
    const vi = yi.map(() => 0.02);
    // R: early/mid/late as the codes 1, 3, 2 (early, late, mid): tau2 0.00777125335470326, rho -0.999999999168517; in
    // time order (numbers or factor levels): tau2 0.00181626815311402, rho -0.0210911997063503
    const ch = rmaMv(yi, vi, { random: "~ t | st", struct: "AR", data: { t: lab, st } });
    close(ch.tau2, [0.00777125335470326], 1e-6);
    expect(ch.rho[0]!).toBeLessThan(-0.999);
    const nu = rmaMv(yi, vi, { random: "~ t | st", struct: "AR", data: { t: st.map((_, i) => (i % 3) + 1), st } });
    close(nu.tau2, [0.00181626815311402], 1e-6);
    close(nu.rho, [-0.0210911997063503], 1e-4);
  });

  it("as R, unchanged: jonckheereTest with an empty listed level gives the test without it (DescTools, PMCMRplus)", () => {
    const xj = [1.1, 2.0, 1.6, 2.4, 3.5, 2.9, 3.1, 4.6, 4.0, 3.8, 5.2, 4.9];
    const gj = xj.map((_, i) => ["a", "b", "d"][Math.floor(i / 4)]!);
    const without = jonckheereTest(xj, gj, { levels: ["a", "b", "d"] });
    const withEmpty = jonckheereTest(xj, gj, { levels: ["a", "b", "c", "d"] });
    expect(withEmpty).toEqual(without);
    expect(without.statistic).toBe(46);
    // clinfun stops on the ordered factor with the empty level (D1487); its value without it: p 0.000461760461760496
    close([jonckheereTest(xj, gj, { levels: ["a", "b", "c", "d"], variant: "clinfun" }).pValue], [0.000461760461760496], 1e-12);
  });
});
