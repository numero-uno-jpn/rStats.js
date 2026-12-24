// 1.49.2, block D: the faults of the review of 1.49.0 in the meta-analysis functions. Expected values: R (meta 8.5-0,
// metafor 5.2-1, netmeta 3.7-0, experiments/fix1492/D/01-r.out) and equivalent calls
import { describe, expect, it } from "vitest";
import {
  confintRma, confintRmaMv, cumulRmaMh, decompDesign, discomb, escalc, glm, glmInfluence, lm, lmCooksDistance, lmRstudent,
  metabias, metabin, metacont, metacum, metagen, metainc, metainf, metamean, metaprop, metapropGlmm, metaSubgroup, netmeta, netrank, pairwise,
  predictRma, regtest, rma, rmaGlmm, rmaMh, rmaMv, rmaPeto, robustRma, trimfill, vcalc,
} from "../src/index.js";
import { format } from "../src/entries/format.js";
import { forestPlotData } from "../src/entries/plot.js";

const num = (x: number | number[]) => (Array.isArray(x) ? x[0]! : x);
const Y = [0.1, 0.5, 0.9, 0.3, 1.4];
const V = [0.04, 0.09, 0.05, 0.02, 0.1];

describe("refits", () => {
  it("metaprop has no test in any step (NaN), a given null effect is tested in every step", () => {
    const m = metaprop([10, 20, 30, 25], [50, 60, 70, 80]);
    expect(metainf(m, { pooled: "random" }).pval).toEqual([NaN, NaN, NaN, NaN]);
    expect(metacum(m).pval).toEqual([NaN, NaN, NaN, NaN]);
    expect(trimfill(m).meta["pval.random"]).toBeNaN();
    const r = metamean([10, 20, 30], [5, 6, 7], [1, 2, 3], { nullEffect: 6 });
    expect(metacum(r).pval[2]).toBeCloseTo(r["pval.common"], 12);
  });
  it("metaSubgroup with a common tau2 keeps Hartung-Knapp and levelMa of the refits", () => {
    const TE = [0.1, 0.5, -0.2, 0.8, 0.3, 0.9], S = [0.1, 0.2, 0.15, 0.25, 0.1, 0.3];
    const o = { methodRandomCi: "HK", levelMa: 0.99 } as const;
    const s = metaSubgroup(metagen(TE, S, o), [1, 1, 1, 2, 2, 2], (r) => metagen(r.map((i) => TE[i]!), r.map((i) => S[i]!), o), { tauCommon: true });
    const tau2 = s["tau2.w"][0]!;
    const w = [0, 1, 2].map((i) => 1 / (S[i]! ** 2 + tau2)), sw = w[0]! + w[1]! + w[2]!;
    const mu = w.reduce((a, x, i) => a + x * TE[i]!, 0) / sw;
    const sehk = Math.sqrt(w.reduce((a, x, i) => a + x * (TE[i]! - mu) ** 2, 0) / 2 / sw);
    expect(s["seTE.random.w"][0]).toBeCloseTo(sehk, 12);
    // t quantile 0.995 on 2 df
    expect(s["lower.random.w"][0]).toBeCloseTo(mu - 9.924843200918 * sehk, 8);
  });
  it("metainf and metacum of a metapropGlmm are GLMMs (R's steps)", () => {
    const m = metapropGlmm([1, 5, 30, 2, 18], [20, 40, 50, 60, 25]);
    const i = metainf(m, { pooled: "random" });
    [-0.977559204559527, -1.22271762439077, -1.85572844786006, -0.815739764441886, -1.94878248190088].forEach((v, j) => expect(i.TE[j]).toBeCloseTo(v, 3));
    expect(i.upper[2]).toBeCloseTo(-0.0358399024106488, 3);
    const c = metacum(m, { pooled: "random" });
    [-2.94443897916609, -2.19722457733622, -1.41389122348123, -1.94878248190088, -1.36573743743718].forEach((v, j) => expect(c.TE[j]).toBeCloseTo(v, 3));
    expect(c.lower[0]).toBeCloseTo(-4.95531879758058, 6);
    expect(c.tau2[0]).toBeNaN();
    expect(() => metainf(m, { methodTau: "DL" })).toThrow(RangeError);
  });
  it("trimfill keeps the method of the tau2 interval", () => {
    expect(trimfill(metagen([0.1, 0.5, -0.2, 0.8, 0.3], [0.1, 0.2, 0.15, 0.25, 0.1], { methodTauCi: "BJ" })).meta.methodTauCi).toBe("BJ");
  });
  it("cumul and leave1out of rmaPeto give NaN for a step without events, and take typed arrays", () => {
    const f = rmaPeto({ ai: [0, 6, 3], bi: [20, 300, 228], ci: [0, 29, 11], di: [20, 274, 209] });
    const c = cumulRmaMh(f);
    expect(c.estimate[0]).toBeNaN();
    expect(c.estimate[2]).toBeCloseTo(f.beta, 12);
    const t = (v: number[]) => Float64Array.from(v) as unknown as number[];
    const g = rmaMh({ ai: t([4, 6, 3, 62]), bi: t([119, 300, 228, 13]), ci: t([11, 29, 11, 8]), di: t([128, 274, 209, 80]) });
    expect(cumulRmaMh(g).estimate[3]).toBeCloseTo(g.beta, 12);
  });
});

describe("unknown values", () => {
  const m = () => metagen([0.1, 0.5, 0.3], [0.1, 0.2, 0.3]);
  const calls: [string, () => unknown][] = [
    ["metabin sm", () => metabin([10, 12], [50, 60], [5, 9], [50, 55], { sm: "or" as never })],
    ["metabin method", () => metabin([10, 12], [50, 60], [5, 9], [50, 55], { method: "mh" as never })],
    ["metabin methodIncr", () => metabin([10, 12], [50, 60], [5, 9], [50, 55], { methodIncr: "x" as never })],
    ["metacont sm", () => metacont([9, 9], [1, 2], [1, 1], [9, 9], [0, 0], [1, 1], { sm: "md" as never })],
    ["metainc method", () => metainc([1, 2], [9, 9], [2, 3], [9, 9], { method: "mh" as never })],
    ["metaprop sm", () => metaprop([1, 2], [9, 9], { sm: "logit" as never })],
    ["metagen methodRandomCi", () => metagen([1, 2], [1, 1], { methodRandomCi: "hk" as never })],
    ["metagen methodTauCi", () => metagen([1, 2], [1, 1], { methodTauCi: "qp" as never })],
    ["metagen levelMa", () => metagen([1, 2], [1, 1], { levelMa: 95 })],
    ["metainf pooled", () => metainf(m(), { pooled: "Random" as never })],
    ["metabias method", () => metabias(m(), { method: "egger" as never })],
    ["netrank smallValues", () => netrank(netmeta([0.5, 0.9], [0.3, 0.3], ["A", "A"], ["B", "C"], ["1", "2"]), { smallValues: "Desirable" as never })],
    ["pairwise sm", () => pairwise({ treat: ["A", "B"], studlab: ["1", "1"], n: [10, 10], event: [1, 2] }, { sm: "or" as never })],
    ["rmaMv test", () => rmaMv([1, 2], [1, 1], { test: "knha" as never })],
    ["rmaGlmm test", () => rmaGlmm({ measure: "PLO", xi: [1, 2], ni: [9, 9], test: "T" as never })],
    ["regtest model", () => regtest(Y, V, { model: "foo" as never })],
    ["predictRma predtype", () => predictRma(rma(Y, V), { predtype: "foo" as never })],
    ["escalc to", () => escalc("OR", { ai: [1], bi: [2], ci: [3], di: [4], to: "foo" as never })],
  ];
  it.each(calls)("%s is a RangeError", (_, call) => expect(call).toThrow(RangeError));
});

describe("netmeta", () => {
  it("refuses an incomplete or repeated set of a multi-arm study (netmeta's error)", () => {
    const msg = /wrong number of comparisons/;
    expect(() => netmeta([0.5, 0.9], [0.3, 0.3], ["A", "A"], ["B", "C"], ["m", "m"])).toThrow(msg);
    expect(() => netmeta([0.5, 0.5], [0.3, 0.3], ["A", "A"], ["B", "B"], ["m", "m"])).toThrow(msg);
    // a contrast that is missing, or has a seTE of 0, leaves the set incomplete in the same way
    const [t1, t2, st] = [["A", "A", "B", "A"], ["B", "C", "C", "B"], ["m", "m", "m", "s"]];
    const inactiveA = (te: number[], se: number[], a: string[], b: string[], s: string[]) => discomb(te, se, a, b, s, { inactive: "A" });
    for (const f of [netmeta, inactiveA]) {
      expect(() => f([0.2, 0.5, NaN, 0.3], [0.2, 0.25, 0.3, 0.2], t1, t2, st)).toThrow(msg);
      expect(() => f([0.2, 0.5, 0.3, 0.3], [0.2, 0.25, 0, 0.2], t1, t2, st)).toThrow(msg);
      // an arm missing as a whole leaves a complete two-arm study: fitted, with the warning
      const r = f([0.2, NaN, NaN, 0.3], [0.2, 0.25, 0.3, 0.2], t1, t2, st);
      expect(r.warnings.join()).toMatch(/not considered/);
      const est = (x: typeof r) => ("TE.common" in x ? x["TE.common"] : x["Comp.common"]);
      expect(JSON.stringify(est(r))).toMatch(/\d\.\d/);
      expect(est(r)).toEqual(est(f([0.2, 0.3], [0.2, 0.2], ["A", "A"], ["B", "B"], ["m", "s"])));
    }
    expect(() => discomb([0.5, 0.9], [0.3, 0.3], ["A", "A"], ["B", "C"], ["m", "m"])).toThrow(msg);
    expect(() => netmeta([0.5, 0.9], [0.2, Infinity], ["A", "A"], ["B", "C"], ["1", "2"])).toThrow(RangeError);
  });
  it("discomb with multi-arm studies: netmeta's df and tau2 (R)", () => {
    const d = discomb([0.5, 1.9, 1.4, -0.3, 1.7], [0.3, 0.3, 0.3, 0.2, 0.25], ["A", "A", "B", "A", "B"], ["B", "C", "C", "B", "C"], ["m", "m", "m", "s1", "s2"], { inactive: "A" });
    expect(d["df.Q.additive"]).toBe(2);
    expect(d.tau2).toBeCloseTo(0.1001923, 7);
    expect(d["Comp.random"][0]).toBeCloseTo(-0.03082013, 7);
    expect(d["seComp.random"][0]).toBeCloseTo(0.2751402, 7);
    const e = discomb([0.1, 0.9, 0.8, 1.5, -0.4, 0.6], [0.2, 0.25, 0.3, 0.2, 0.2, 0.3], ["A", "A", "B", "A", "B", "A"], ["B", "C", "C", "B", "C", "C"], ["s1", "s1", "s1", "s2", "s3", "s4"], { inactive: "A" });
    expect([e["df.Q.additive"], Number(e.tau2.toFixed(7))]).toEqual([3, 0.4430393]);
    expect(e["seComp.random"][0]).toBeCloseTo(0.441556, 6);
  });
  it("decompDesign with ':' in a treatment name", () => {
    const run = (a: string) => decompDesign(netmeta([0.1, 0.9, 0.3, 0.5, 0.2], [0.2, 0.2, 0.2, 0.2, 0.2], [a, a, a, a, "B"], ["B", "B", "C", "C", "C"], ["1", "2", "3", "4", "5"]));
    expect(run("A:x")["Q.decomp"]).toEqual(run("A")["Q.decomp"]);
  });
  it("pairwise refuses more events than patients", () => {
    expect(() => pairwise({ treat: ["A", "B"], studlab: ["1", "1"], n: [10, 10], event: [12, 3] }, { sm: "RD" })).toThrow(RangeError);
  });
});

describe("rma and the other metafor functions", () => {
  it("confintRma of an equal-effects fit is metafor's error for every type", () => {
    for (const method of ["EE", "FE"] as const) for (const type of ["QP", "PL"] as const) expect(() => confintRma(rma(Y, V, { method }), { type })).toThrow(/random-effects component/);
  });
  it("escalc refuses negative cells and recodes +-Inf of SMD and ZCOR", () => {
    expect(() => escalc("RD", { ai: [12], ci: [4], n1i: [10], n2i: [12] })).toThrow(/larger than the corresponding group sizes/);
    expect(() => escalc("PETO", { ai: [5], bi: [-1], ci: [3], di: [5] })).toThrow(/negative/);
    for (const r of [escalc("SMD", { m1i: [2], sd1i: [0], n1i: [10], m2i: [1], sd2i: [0], n2i: [10] }), escalc("ZCOR", { ri: [1], ni: [10] })]) {
      expect([r.yi, r.vi]).toEqual([[NaN], [NaN]]);
      expect(r.warnings[0]).toMatch(/Recoded to NAs/);
    }
  });
  it("rma says when Fisher scoring did not converge", () => {
    expect(() => rma(Y, V, { control: { maxiter: 2, threshold: 1e-12 } })).toThrow(/did not converge/);
    expect(() => rma(Y, V, { control: { threshold: 1e-30, maxiter: 1000 } })).not.toThrow();
  });
  it("predictRma's se does not depend on a shift of the moderator", () => {
    const x = [1, 2, 3, 4, 5];
    const f = rma(Y, V, { mods: x.map((a) => a + 1e8) });
    expect(num(predictRma(f, { newmods: [3 + 1e8] }).se)).toBeCloseTo(0.1998861, 7);
  });
  it("regtest does not give the moderator's test for a predictor it dropped", () => {
    const n = [10, 20, 30, 45, 80];
    expect(() => regtest(rma(Y, V, { mods: n }), { predictor: "ni", ni: n })).toThrow(/full rank/);
  });
  it("mods as a typed array", () => {
    const a = rma([1, 2, 4, 3], [0.1, 0.2, 0.1, 0.2], { mods: new Float64Array([1, 2, 3, 4]) as unknown as number[] });
    expect(a.beta.rows).toEqual(rma([1, 2, 4, 3], [0.1, 0.2, 0.1, 0.2], { mods: [1, 2, 3, 4] }).beta.rows);
  });
  it("lm and glm influence functions refuse the other kind of fit", () => {
    const g = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
    expect(() => lmCooksDistance(g as never)).toThrow(/for an lm fit/);
    expect(() => lmRstudent(g as never)).toThrow(/for an lm fit/);
    expect(() => glmInfluence(lm([1, 2, 3], [1, 3, 2]) as never)).toThrow(/for a glm fit/);
  });
  it("missing cluster labels are errors", () => {
    expect(() => vcalc([0.1, 0.2], { cluster: [NaN, NaN], obs: [1, 2], rho: 0.5 })).toThrow(/missing values/);
    expect(() => vcalc([0.1, 0.2], { cluster: [null, null] as never, obs: [1, 2], rho: 0.5 })).toThrow(/missing values/);
    const f = rma([...Y, 0.2, 0.6, 0.8], [...V, 0.03, 0.05, 0.02]);
    expect(() => robustRma(f, [1, 1, 2, 2, NaN, NaN, 3, 3])).toThrow(/missing values/);
  });
  it("rmaGlmm CM.EL finds the maximum on sparse tables", () => {
    const t = { measure: "OR", ai: [45, 5, 30, 10, 25], bi: [5, 45, 20, 40, 25], ci: [5, 40, 10, 30, 24], di: [45, 10, 40, 20, 26] } as const;
    const f = rmaGlmm({ ...t, model: "CM.EL" } as never);
    expect(f["fit.stats"].ll).toBeGreaterThan(-19.15);
    expect(f.tau2).toBeGreaterThan(4);
    expect(f.tau2).toBeLessThan(10);
  });
  it("confintRmaMv of tiny-scale data is the interval of the data at scale 1", () => {
    const y = [0.1, 0.3, 0.2, -0.1, 0, 0.1, 0.5, 0.4], v = [0.02, 0.03, 0.02, 0.04, 0.02, 0.03, 0.05, 0.02], d = [1, 1, 1, 2, 2, 2, 3, 3];
    const run = (s: number) => confintRmaMv(rmaMv(y.map((x) => x * s), v.map((x) => x * s * s), { random: "~ 1 | d", data: { d } })).random[0]!;
    const one = run(1), tiny = run(1e-12);
    expect(tiny["ci.ub"] / 1e-24 / one["ci.ub"]).toBeCloseTo(1, 4);
  });
  it("forestPlotData keeps the studies' numbers and labels after one left out", () => {
    const t = { ai: [4, 0, 3, 2, 5], bi: [119, 300, 228, 50, 10], ci: [11, 0, 11, 7, 6], di: [128, 274, 209, 60, 11] };
    const slab = ["a", "b", "c", "d", "e"];
    const labels = (x: ReturnType<typeof forestPlotData>) => x.layers.studies.map((s) => (s as { label: string }).label);
    for (const fit of [rmaPeto({ ...t, slab }), rmaMh({ ...t, slab })]) {
      expect(labels(forestPlotData(fit))).toEqual(["a", "c", "d", "e"]);
      expect(labels(forestPlotData(fit, { labels: slab }))).toEqual(["a", "c", "d", "e"]);
    }
    expect(labels(forestPlotData(rmaMh(t)))).toEqual(["Study 1", "Study 3", "Study 4", "Study 5"]);
    expect(labels(forestPlotData(rmaGlmm({ measure: "OR", ...t })))).toEqual(["Study 1", "Study 3", "Study 4", "Study 5"]);
  });
  it("metagen with a seTE of 0 counts an invalid value", () => {
    expect(metagen([0.2, 0.5, 0.9], [0, 0.2, 0.3]).dataUsage!.dropped[0]).toMatchObject({ reason: "invalidValue", variable: "seTE" });
  });
  it("format shows the heterogeneity of two studies", () => {
    const text = format(metacont([20, 30], [5, 6], [2, 1], [22, 28], [4, 5], [2, 1.5]));
    expect(text).toMatch(/I\^?2|I²/);
    expect(text).not.toMatch(/NaN/);
  });
});
